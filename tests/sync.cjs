const assert=require("node:assert/strict");const S=require("../public/sync.js");
const day="2030-01-01", zero=()=>({cfg:{levels:{},skip:[],extra:[]},stats:{},days:{}});
const records=new Map();
async function transport(op,token,rev,blob){
 const r=records.get(token);
 if(op==="read"){if(r?.revoked)return {revoked:true};if(!r)return {exists:false,rev:0};return {exists:true,rev:r.rev,...(rev===r.rev?{unchanged:true}:{blob:r.blob})}}
 if(op==="revoke"){records.set(token,{revoked:true});return {ok:true}}
 if(r?.revoked)return {revoked:true};if((r?.rev||0)!==rev)return {conflict:true};records.set(token,{rev:rev+1,blob});return {rev:rev+1}
}
function device(){let value=zero(),m=new Map();const c=S.controller({get:()=>value,apply:x=>value=x,status:()=>{},storage:{getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},transport,poll:1e6,debounce:1e6});return {c,get:()=>value,set:x=>{value=x;c.absorb(value)}}}
(async()=>{
 const A=device(),B=device();try{
 A.c.enable();await A.c.run();const x=await A.c.compactBackup(new Date().toISOString());
 assert.equal(x.app,"study-template-v1");await B.c.importLink(x.sync);await B.c.run();
 let a=structuredClone(A.get());a.days[day]={date:day,mins:20,ans:4,ok:3,done:{a:true}};A.set(a);
 let b=structuredClone(B.get());b.days[day]={date:day,mins:10,ans:3,ok:2,done:{b:true}};B.set(b);
 await Promise.all([A.c.run(),B.c.run()]);await A.c.run();await B.c.run();
 assert.equal(A.get().days[day].ans,7);assert.equal(B.get().days[day].ans,7);assert.equal(A.get().days[day].mins,30);assert.equal(B.get().days[day].mins,30);assert.deepEqual(A.get().days[day].done,{a:true,b:true});
 await B.c.importLink(x.sync);await B.c.run();assert.equal(B.get().days[day].ans,7);
 await A.c.revoke();await B.c.run();assert.equal(B.c.info.kind,"revoked");
 console.log("PASS mock sync: concurrent progress, compact backup, deduplication, revocation");
 }finally{A.c.close();B.c.close()}
})().catch(e=>{console.error(e);process.exit(1)});
