// Accountless capability API. Each id is a SHA-256 hash of a random
// derived access token; the master encryption key never reaches this service.
const ORIGIN = Deno.env.get("STUDY_APP_ORIGIN") || "";
const MAX_BLOB = 750000;
const cors = {
 "Access-Control-Allow-Origin": ORIGIN,
 "Access-Control-Allow-Methods":"POST, OPTIONS",
 "Access-Control-Allow-Headers":"content-type",
 "Access-Control-Max-Age":"600",
 "Vary":"Origin",
 "Cache-Control":"no-store"
};
function json(value:unknown,status=200){return new Response(JSON.stringify(value),{status,headers:{...cors,"Content-Type":"application/json"}})}
const hex=(u:Uint8Array)=>Array.from(u,b=>b.toString(16).padStart(2,"0")).join("");
async function db(path:string,body?:unknown){
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)throw Error("Server configuration");
 const r=await fetch(url+"/rest/v1/"+path,{method:body===undefined?"GET":"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok)throw Error("Backend unavailable");
 return await r.json();
}
function row(id:string){return db("study_sync_links?id=eq."+id+"&select=revision,revoked,payload&limit=1").then(x=>x[0]??null)}
Deno.serve(async(req:Request)=>{
 // Browser origins are restricted, but the capability itself is mandatory.
 if(req.headers.get("origin")!==ORIGIN)return json({error:"forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method"},405);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return json({error:"format"},415);
 try{
  const declared=Number(req.headers.get("content-length")||0);
  if(declared>MAX_BLOB+2048)return json({error:"size"},413);
  // Limit streamed bytes too; clients may omit Content-Length.
  const reader=req.body?.getReader();if(!reader)return json({error:"format"},400);
  const chunks:Uint8Array[]=[];let len=0;
  while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>MAX_BLOB+2048){await reader.cancel();return json({error:"size"},413)}chunks.push(value)}
  const data=new Uint8Array(len);let off=0;for(const c of chunks){data.set(c,off);off+=c.length}
  let x;try{x=JSON.parse(new TextDecoder().decode(data))}catch{return json({error:"format"},400)}
  if(!x||typeof x.token!=="string"||!(/^[0-9a-f]{64}$/).test(x.token)||!["read","write","revoke"].includes(x.op)||!Number.isInteger(x.rev)||x.rev<0||x.rev>2147483646)return json({error:"invalid"},400);
  const id=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x.token))));
  if(x.op==="read"){
   const r=await row(id);if(!r)return json({exists:false,rev:0});
   if(r.revoked)return json({revoked:true},410);
   if(x.rev===r.revision)return json({exists:true,unchanged:true,rev:r.revision});
   return json({exists:true,rev:r.revision,blob:r.payload});
  }
  if(x.op==="revoke"){
   const old=await row(id);if(!old)return json({error:"not_found"},404);if(old.revoked)return json({revoked:true},410);
   const rev=await db("rpc/study_sync_revoke",{p_id:id});return rev?json({ok:true}):json({revoked:true},410);
  }
  if(typeof x.blob!=="string"||x.blob.length>MAX_BLOB||!(/^[jg]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$/).test(x.blob))return json({error:"payload"},400);
  if(x.rev===0){
   const code=await db("rpc/study_sync_create",{p_id:id,p_payload:x.blob});
   if(code===1)return json({rev:1});if(code===-1)return json({error:"capacity"},429);
   const old=await row(id);return old?.revoked?json({revoked:true},410):json({conflict:true},409);
  }
  const rev=await db("rpc/study_sync_write",{p_id:id,p_rev:x.rev,p_payload:x.blob});
  if(rev)return json({rev});
  const old=await row(id);return old?.revoked?json({revoked:true},410):json({conflict:true},409);
 }catch(_){return json({error:"unavailable"},503)}
});

