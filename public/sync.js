/* Aprobado · Plantilla: encrypted, accountless, opt-in progress sync.
   The recovery file contains the only master key. The server sees a derived
   access token and AES-GCM ciphertext, never the study data or encryption key. */
(function(root){
"use strict";
const ORIGIN=root.STUDY_CONFIG?.syncOrigin||root.location?.origin||"http://localhost:8080";
const ENDPOINT=root.STUDY_CONFIG?.syncEndpoint||"";
const KEY="study-template-v1-sync-v1",enc=new TextEncoder(),dec=new TextDecoder();
const MAX_FILE=5_000_000,MAX_BLOB=750_000;
// Native compression is not exposed by every embedded Android/iOS WebView.
// A pinned local pako build supplies gzip only when needed; never send keys or
// progress to an external codec or fetch a dependency from a CDN.
const zipLib=()=>typeof module!=="undefined"&&module.exports?require("./gzip-fallback.js"):root.pako;
const syncError=(kind,msg)=>Object.assign(new Error(msg),{syncKind:kind});
function joinBytes(parts,size){const out=new Uint8Array(size);let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length}return out}
async function zipBytes(bytes){
 if(typeof root.CompressionStream==="function")try{return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new root.CompressionStream("gzip"))).arrayBuffer())}catch(_){}
 try{const p=zipLib();if(p?.gzip)return p.gzip(bytes)}catch(_){}
 // Existing clients already understand the uncompressed encrypted JSON type.
 return bytes;
}
async function unzipBytes(bytes){
 if(typeof root.DecompressionStream==="function"){
  let reader;
  try{reader=new Blob([bytes]).stream().pipeThrough(new root.DecompressionStream("gzip")).getReader();let parts=[],size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_FILE){await reader.cancel();throw syncError("data","Copia demasiado grande")}parts.push(value)}return joinBytes(parts,size)}catch(e){if(e?.syncKind)throw e;try{await reader?.cancel()}catch(_){}}
 }
 const p=zipLib();if(!p?.Inflate)throw syncError("incompatible","Este navegador no puede abrir copias comprimidas; actualiza Aprobado · Plantilla");
 // Stream 64 KiB output chunks, aborting at the same decompressed limit as
 // the native path. A malformed compressed payload cannot allocate an
 // unbounded result, even if the native decompressor is unavailable.
 const i=new p.Inflate({windowBits:31,chunkSize:65536});let parts=[],size=0;
 i.onData=value=>{size+=value.length;if(size>MAX_FILE)throw syncError("data","Copia demasiado grande");parts.push(value)};
 if(!i.push(bytes,true)||i.err||!i.ended)throw syncError("data","Formato comprimido inválido");
 return joinBytes(parts,size);
}
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const safeKey=k=>typeof k==="string"&&k.length<=4096&&!["__proto__","prototype","constructor"].includes(k);
const clone=o=>JSON.parse(JSON.stringify(o));
const eq=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
function safe(o,depth=0){
 if(depth>32)throw Error("Datos demasiado profundos");
 if(o===null||typeof o==="boolean"||typeof o==="string")return;
 if(typeof o==="number"&&Number.isFinite(o))return;
 if(Array.isArray(o)){if(o.length>100000)throw Error("Lista demasiado grande");o.forEach(x=>safe(x,depth+1));return}
 if(!plain(o))throw Error("Datos inválidos");
 for(const [k,v] of Object.entries(o)){if(!safeKey(k))throw Error("Clave inválida");safe(v,depth+1)}
}
function snapshot(s){const o={cfg:clone(s?.cfg||{}),stats:clone(s?.stats||{}),days:clone(s?.days||{})};safe(o);if(![o.cfg,o.stats,o.days].every(plain))throw Error("Copia inválida");return o}
function stable(x){if(Array.isArray(x))return "["+x.map(stable).join(",")+"]";if(plain(x))return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+stable(x[k])).join(",")+"}";return JSON.stringify(x)}
const pathKey=p=>JSON.stringify(p);
const paths=k=>{const p=JSON.parse(k);if(!Array.isArray(p)||!p.length||p.length>8||!p.every(safeKey))throw Error("Ruta inválida");return p};
const pos=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0?n:0;
const stampCmp=(a,b)=>!a?-1:!b?1:a[0]-b[0]||String(a[1]).localeCompare(String(b[1]));
const newer=(a,b)=>stampCmp(a,b)>0?a:b;
// A guided study timer is one atomic record. Ended sessions cannot reopen
// if an offline device later sends a stale phase. A newer distinct session wins.
function compareGuide(a,b){
 if(!plain(a)||!plain(b))return 0;
 if(a.id!==b.id)return pos(a.t0)-pos(b.t0)||String(a.id).localeCompare(String(b.id));
 const order=Number(a.phase==="ended")-Number(b.phase==="ended")||pos(a.step)-pos(b.step);
 if(order)return order;
 // Independent devices can complete the very same phase while disconnected.
 // For equal live steps, the first transition defines the shared deadline:
 // a suspended device advancing an old timer later must not extend the rest
 // or inflate elapsed study time. Older records without a deadline keep the
 // previous fallback; terminal records still dominate every active record.
 if(a.phase===b.phase&&a.phase!=="ended"&&Number.isFinite(a.end)&&Number.isFinite(b.end)&&a.end!==b.end)return b.end-a.end;
 return pos(a.workMs)-pos(b.workMs);
}
function pickRegister(k,a,b){if(!b)return a;const p=paths(k);if(p.length===3&&p[0]==="days"&&p[2]==="guide"&&a[2]&&b[2]){const n=compareGuide(a[3],b[3]);if(n)return n>0?a:b}return newer(a,b)}
function at(o,p){for(const k of p){if(!plain(o)||!own(o,k))return undefined;o=o[k]}return o}
function set(o,p,yes,v){for(let i=0;i<p.length-1;i++){const k=p[i];if(!plain(o[k])){if(!yes)return;o[k]={}}o=o[k]}const k=p.at(-1);if(yes)o[k]=clone(v);else delete o[k]}
function make(s){return {v:1,base:snapshot(s),r:{},n:{},m:{},a:{},clock:0}}
function validate(r){safe(r);if(r?.v!==1||!plain(r.base)||!["r","n","m","a"].every(k=>plain(r[k]))||!Number.isSafeInteger(r.clock)||r.clock<0)throw Error("Copia de sincronización inválida");snapshot(r.base);
 for(const [k,v] of Object.entries(r.r)){paths(k);if(!Array.isArray(v)||v.length!==4||!Number.isSafeInteger(v[0])||typeof v[1]!=="string"||typeof v[2]!=="boolean")throw Error("Campo inválido")}
 for(const [k,v] of Object.entries(r.n)){paths(k);if(!plain(v)||Object.values(v).some(n=>!Number.isFinite(n)||n<0))throw Error("Contador inválido")}
 for(const [k,v] of Object.entries(r.m)){paths(k);if(!Number.isFinite(v)||v<0)throw Error("Máximo inválido")}
 for(const v of Object.values(r.a)){if(!Array.isArray(v)||v.length>2||v.some(x=>!Array.isArray(x)||!Number.isSafeInteger(x[0])||typeof x[1]!=="string"||!plain(x[2])))throw Error("Respuesta inválida")}
 return r;
}
function tail(a,b){const u=new Map();for(const e of [...(a||[]),...(b||[])]){const k=e[0]+":"+e[1];const old=u.get(k);if(!old||stable(e)>stable(old))u.set(k,e)}return [...u.values()].sort(stampCmp).slice(-2)}
function join(a,b){validate(a);validate(b);if(stable(a.base)!==stable(b.base))throw Error("La copia no corresponde a este vínculo");const o=clone(a);
 for(const [k,v] of Object.entries(b.r))o.r[k]=clone(pickRegister(k,v,o.r[k]));
 for(const [k,v] of Object.entries(b.n)){const x=o.n[k]||(o.n[k]={});for(const [d,n] of Object.entries(v))x[d]=Math.max(pos(x[d]),pos(n))}
 for(const [k,v] of Object.entries(b.m))o.m[k]=Math.max(pos(o.m[k]),v);
 for(const [k,v] of Object.entries(b.a))o.a[k]=tail(o.a[k],v);
 o.clock=Math.max(a.clock,b.clock);return o;
}
const CFG_SETS=new Set(["extra","skip","flag","badges","animationUnlocks"]);
const CFG_GROW=new Set(["badges","animationUnlocks"]);
function capture(rep,before,after,actor,clock=Date.now(),legacy=false){
 const a=snapshot(before),b=snapshot(after),t=Math.max(rep.clock+1,clock),stamp=[t,actor];let changed=false;
 function reg(p,v,has=true){rep.r[pathKey(p)]=[...stamp,has,has?clone(v):null];changed=true}
 function count(p,n){if(n<=0)return;const x=rep.n[pathKey(p)]||(rep.n[pathKey(p)]={});x[actor]=pos(x[actor])+n;changed=true}
 function max(p,v){if(pos(v)>pos(rep.m[pathKey(p)])){rep.m[pathKey(p)]=v;changed=true}}
 function diff(p,x,y){if(eq(x,y))return;if(plain(x)||plain(y)){
   if((x!==undefined&&!plain(x))||(y!==undefined&&!plain(y))){reg(p,y,y!==undefined);return}
   for(const k of new Set([...Object.keys(x||{}),...Object.keys(y||{})]))diff([...p,k],x?.[k],y?.[k]);return
 }reg(p,y,y!==undefined)}
 for(const k of new Set([...Object.keys(a.cfg),...Object.keys(b.cfg)])){
  if(CFG_SETS.has(k)){const x=new Set(a.cfg[k]||[]),y=new Set(b.cfg[k]||[]);for(const v of new Set([...x,...y]))if(y.has(v)!==x.has(v)&&(!CFG_GROW.has(k)||y.has(v)))reg(["$set",k,String(v)],y.has(v));}
  else diff(["cfg",k],a.cfg[k],b.cfg[k]);
 }
 for(const id of new Set([...Object.keys(a.stats),...Object.keys(b.stats)])){
  const x=a.stats[id]||{},y=b.stats[id]||{};if(eq(x,y))continue;
  const ds=pos(y.s)-pos(x.s),dc=pos(y.c)-pos(x.c);
  count(["stats",id,"s"],ds);count(["stats",id,"c"],dc);
  if(ds>0){const event=legacy||ds!==1?{legacy:true,st:pos(y.st),f:!!y.f,w:y.w??null,l:y.l??""}:{ok:dc>0,w:y.w??null,l:y.l??""};
    rep.a[id]=tail(rep.a[id],[[...stamp,event]]);changed=true;
    if((legacy||dc===0)&&y.w!=null)reg(["stats",id,"w"],y.w);
    if(y.l!=null)reg(["stats",id,"l"],y.l);
  }else if(x.f!==y.f||legacy&&x.st!==y.st){reg(["$meta",id],{f:!!y.f,legacy:!!legacy,st:pos(y.st),w:y.w??null,l:y.l??""})}
 }
 for(const d of new Set([...Object.keys(a.days),...Object.keys(b.days)])){
  const x=a.days[d]||{},y=b.days[d]||{};if(eq(x,y))continue;
  for(const k of ["mins","ans","ok","sess"])count(["days",d,k],pos(y[k])-pos(x[k]));
  for(const k of ["combo","simBest","chest"])if(pos(y[k])>pos(x[k]))max(["days",d,k],y[k]);
  diff(["days",d,"done"],x.done||{},y.done||{});
  if(!eq(x.plan,y.plan))reg(["days",d,"plan"],y.plan,y.plan!==undefined);
  if(!eq(x.guide,y.guide)&&y.guide){const k=pathKey(["days",d,"guide"]),v=[...stamp,true,clone(y.guide)];rep.r[k]=clone(pickRegister(k,v,rep.r[k]));changed=true}
  for(const [id,n] of Object.entries(y.guidedMinutes||{}))if(pos(n)>pos(x.guidedMinutes?.[id]))max(["days",d,"guidedMinutes",id],n);
  const old=new Set((x.finals||[]).map(stable));for(const v of y.finals||[])if(!old.has(stable(v)))reg(["$final",d,stable(v)],v);
  for(const k of new Set([...Object.keys(x),...Object.keys(y)]))if(!["date","mins","ans","ok","sess","combo","simBest","chest","done","plan","guide","guidedMinutes","finals"].includes(k))diff(["days",d,k],x[k],y[k]);
 }
 if(changed)rep.clock=t;return changed;
}
function materialize(rep){
 validate(rep);const o=snapshot(rep.base),sets={},fin={},meta={};
 const isReg=p=>p[0]==="cfg"||p[0]==="days"||p[0]==="stats";
 for(const [k,x] of Object.entries(rep.r).sort((a,b)=>stampCmp(a[1],b[1]))){const p=paths(k);
  if(p[0]==="$set"&&p.length===3&&CFG_SETS.has(p[1])){const s=sets[p[1]]||(sets[p[1]]=new Set(o.cfg[p[1]]||[]));if(x[2]&&x[3])s.add(p[2]);else s.delete(p[2])}
  else if(p[0]==="$final"&&p.length===3&&x[2]){const list=fin[p[1]]||(fin[p[1]]=new Map((o.days[p[1]]?.finals||[]).map(v=>[stable(v),v])));list.set(p[2],x[3])}
  else if(p[0]==="$meta"&&p.length===2)meta[p[1]]=x;
  else if(isReg(p))set(o,p,x[2],x[3]);
 }
 for(const [k,x] of Object.entries(sets))o.cfg[k]=[...x].sort();
 for(const [d,x] of Object.entries(fin))set(o,["days",d,"finals"],true,[...x.values()].sort((a,b)=>pos(a.ts)-pos(b.ts)||stable(a).localeCompare(stable(b))));
 for(const [k,x] of Object.entries(rep.n)){const p=paths(k);if(!isReg(p))continue;set(o,p,true,pos(at(rep.base,p))+Object.values(x).reduce((a,b)=>a+pos(b),0))}
 for(const [k,x] of Object.entries(rep.m)){const p=paths(k);if(isReg(p))set(o,p,true,Math.max(pos(at(rep.base,p)),pos(x)))}
 for(const id of new Set([...Object.keys(rep.a),...Object.keys(meta)])){
  const q=o.stats[id]||(o.stats[id]={s:0,c:0}),origin=rep.base.stats[id]||{};
  const storedWrong=q.w;let st=pos(origin.st),f=!!origin.f,w=origin.w,l=origin.l,events=(rep.a[id]||[]).map(e=>[...e]);
  // Only two consecutive correct answers are used by the app's mastery model.
  // Keeping the last two events globally is enough to reconstruct that level.
  if(pos(q.s)-pos(origin.s)>events.length&&events.length===2){st=0;f=true}
  if(meta[id])events.push([meta[id][0],meta[id][1],{...meta[id][3],meta:true}]);events.sort(stampCmp);
  for(const e of events){const v=e[2];
    if(v.meta){f=!!v.f;if(v.legacy)st=pos(v.st);if(v.w!=null)w=v.w;if(v.l)l=v.l;continue}
    if(v.legacy){st=pos(v.st);f=!!v.f;if(v.w!=null)w=v.w}
    else if(v.ok){st++;if(st>=2)f=false}else{st=0;f=true;w=v.w}
    if(v.l)l=v.l;
  }
  q.st=st;q.f=f;if(w!=null)q.w=w;if(l)q.l=l;
  // A failure preceding the two most recent correct answers can remain in
  // the retained last-wrong register for the review UI, without changing mastery.
  if(!f&&storedWrong!=null)q.w=storedWrong;
 }
 for(const [d,x] of Object.entries(o.days)){x.date=d;x.done=x.done||{};if(x.ans!=null)x.ok=Math.min(pos(x.ans),pos(x.ok))}
 for(const q of Object.values(o.stats)){q.s=pos(q.s);q.c=Math.min(q.s,pos(q.c));q.st=pos(q.st)}
 return o;
}
function deepUnion(a,b){if(plain(a)&&plain(b)){const o=clone(a);for(const [k,v] of Object.entries(b))o[k]=own(o,k)?deepUnion(o[k],v):clone(v);return o}if(Array.isArray(a)&&Array.isArray(b)){const m=new Map([...a,...b].map(x=>[stable(x),x]));return [...m.values()]}return clone(a===undefined?b:a)}
function legacyMerge(remote,local){
 const a=snapshot(remote),b=snapshot(local),o=snapshot(a);
 // Old backups have only totals, not event identities. Never add those totals:
 // max avoids double counting common history; distinct questions are retained.
 for(const [k,v] of Object.entries(b.cfg)){if(!own(o.cfg,k))o.cfg[k]=clone(v);else if(CFG_SETS.has(k)||k==="marks")o.cfg[k]=deepUnion(o.cfg[k],v);else if(k==="levels"){for(const [id,n] of Object.entries(v||{}))o.cfg.levels[id]=Math.max(pos(o.cfg.levels[id]),pos(n))}}
 for(const [id,q] of Object.entries(b.stats)){const x=o.stats[id];if(!x){o.stats[id]=clone(q);continue}const winner=pos(q.s)>pos(x.s)||String(q.l||"")>String(x.l||"")?q:x;o.stats[id]={...clone(winner),s:Math.max(pos(x.s),pos(q.s)),c:Math.max(pos(x.c),pos(q.c))}}
 for(const [d,v] of Object.entries(b.days)){const x=o.days[d];if(!x){o.days[d]=clone(v);continue}for(const k of ["mins","ans","ok","sess","chest","combo","simBest"])if(k in v||k in x)x[k]=Math.max(pos(x[k]),pos(v[k]));x.done={...v.done,...x.done};if(v.finals)x.finals=deepUnion(x.finals||[],v.finals);if(!x.plan&&v.plan)x.plan=clone(v.plan);if(v.guide&&(!x.guide||compareGuide(v.guide,x.guide)>0))x.guide=clone(v.guide);if(v.guidedMinutes){x.guidedMinutes=x.guidedMinutes||{};for(const [id,n] of Object.entries(v.guidedMinutes))x.guidedMinutes[id]=Math.max(pos(x.guidedMinutes[id]),pos(n))}}
 return o
}
const b64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")};
const un64=s=>{if(typeof s!=="string"||!/^[-_A-Za-z0-9]+$/.test(s))throw Error("Formato inválido");return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))};
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const newKey=()=>b64(random(32));
const keyOK=k=>typeof k==="string"&&/^[A-Za-z0-9_-]{43}$/.test(k)&&un64(k).length===32&&b64(un64(k))===k;
function makeLink(k){if(!keyOK(k))throw Error("Clave inválida");return ORIGIN+"/#vincular="+k}
function parseLink(url){const u=new URL(url);if(u.origin!==ORIGIN||u.pathname!=="/"||u.search||u.username||u.password||!u.hash.startsWith("#vincular="))throw Error("Vínculo inválido");const k=u.hash.slice(10);if(!keyOK(k))throw Error("Clave inválida");return k}
async function derive(k){
 if(!keyOK(k))throw Error("Clave inválida");
 const hash=async label=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode("study-template-sync-v1:"+label+":"+k)));
 const token=[...await hash("access")].map(x=>x.toString(16).padStart(2,"0")).join("");
 const aes=await crypto.subtle.importKey("raw",await hash("encryption"),"AES-GCM",false,["encrypt","decrypt"]);return {token,aes};
}
async function linkTag(k){if(!keyOK(k))throw Error("Clave inválida");const h=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode("study-template-sync-v1:display:"+k)));const a=[...h.slice(0,4)].map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();return a.slice(0,4)+"-"+a.slice(4)}
const aad=enc.encode("study-template-v1-progress-sync-v1");
async function cryptoPack(k,rep){validate(rep);const {token,aes}=await derive(k);let bytes=enc.encode(JSON.stringify(rep)),type="j";
 if(bytes.length>MAX_FILE)throw Error("Progreso demasiado grande para sincronizar");
 const zipped=await zipBytes(bytes);if(zipped.length<bytes.length){bytes=zipped;type="g"}
 const iv=random(12),cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},aes,bytes)),blob=type+"."+b64(iv)+"."+b64(cipher);
 if(blob.length>MAX_BLOB)throw Error("Progreso demasiado grande para sincronizar");return {token,blob};
}
async function cryptoUnpack(k,blob){
 if(typeof blob!=="string"||blob.length>MAX_BLOB)throw Error("Copia remota inválida");const [type,v,c,...rest]=blob.split(".");if(rest.length||!["j","g"].includes(type))throw Error("Formato remoto inválido");
 const {aes}=await derive(k),iv=un64(v);if(iv.length!==12)throw Error("IV inválido");let bytes=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad},aes,un64(c)));
 if(type==="g")bytes=await unzipBytes(bytes);
 if(bytes.length>MAX_FILE)throw Error("Copia demasiado grande");return validate(JSON.parse(dec.decode(bytes)));
}
// v3 keeps only the compressed encrypted replica and private recovery link.
// A full copy can be restored offline; it does not depend on the cloud row.
async function compactFile(key,rep,at=new Date().toISOString()){
 const {blob}=await cryptoPack(key,rep);
 return {app:"study-template-v1",v:3,at,sync:{v:2,link:makeLink(key),blob}};
}
async function decodeLinkedBackup(o){
 if(!o||![1,2].includes(o.v))throw Error("Copia vinculada inválida");
 const key=parseLink(o.link),replica=o.v===2?await cryptoUnpack(key,o.blob):validate(o.replica);
 return {key,replica};
}
async function request(op,token,rev,blob){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000);
 try{
  if(root.location?.origin&&root.location.origin!==ORIGIN)throw syncError("origin","Abre Aprobado · Plantilla desde su dirección principal");
  if(!ENDPOINT)throw syncError("server","Sincronización sin configurar");let res;try{res=await fetch(ENDPOINT,{method:"POST",mode:"cors",cache:"no-store",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({op,token,rev,blob}),signal:ac.signal})}catch(_){throw syncError("offline","No se pudo contactar con el servidor")}
  if(res.status===409)return {conflict:true};if(res.status===410)return {revoked:true};if(res.status===429)return {capacity:true};
  if(!res.ok)throw syncError(res.status===400?"data":"server","El servidor rechazó la sincronización");
  let data;try{data=await res.json()}catch(_){throw syncError("server","Respuesta del servidor inválida")}
  if(!plain(data))throw syncError("server","Respuesta del servidor inválida");return data;
 }finally{clearTimeout(timer)}
}
function controller({get,apply,status,storage=root.localStorage,transport=request,poll=25000,debounce=2500}){
 let key=null,rep=null,seen=null,rev=0,dirty=false,serial=0,generation=0,busy=false,timer=null,blocked=false,lastOK=null,actor=b64(random(12)),lastStatus="local",tag=null;
 const say=(kind)=>{lastStatus=kind;status?.({kind,linked:!!key,last:lastOK,tag,rev,dirty})};
 function refreshTag(){const k=key;tag=null;if(k)linkTag(k).then(t=>{if(key===k){tag=t;say(lastStatus)}}).catch(()=>{})}
 function persist(){if(!key||!rep)return;try{storage.setItem(KEY,JSON.stringify({key,rep,rev,dirty,lastOK,blocked}));return true}catch(_){say("storage");return false}}
 function absorb(s){if(!key||!rep)return;try{const next=snapshot(s);if(capture(rep,seen||materialize(rep),next,actor)){dirty=true;serial++;seen=next;if(persist()&&!busy&&!blocked)say("pending");schedule();}else seen=next}catch(_){say("error")}}
 function publishState(next){seen=snapshot(next);if(stable(get())!==stable(seen))apply(snapshot(seen))}
 function schedule(ms=debounce){if(!key||blocked)return;clearTimeout(timer);timer=setTimeout(()=>run(),ms)}
 async function run(){
  if(!key||blocked||busy)return;busy=true;const g=generation,k=key;
  try{
   say("syncing");const {token}=await derive(k);
   for(let tries=0;tries<4;tries++){
    if(g!==generation)return;
    const remote=await transport("read",token,rev);
    if(g!==generation)return;
    if(remote.revoked){blocked=true;persist();say("revoked");return}
    if(remote.capacity){say("capacity");persist();return}
    if(typeof remote.exists!=="boolean"||!Number.isSafeInteger(remote.rev)||remote.rev<0||remote.exists&&remote.rev<1)throw syncError("server","Revisión remota inválida");
    if(!remote.exists){rev=0;dirty=true}
    else if(!remote.unchanged){
      let other;try{other=await cryptoUnpack(k,remote.blob)}catch(e){throw e?.syncKind?e:syncError("data","La copia remota no se pudo descifrar")}
      if(g!==generation)return;
      absorb(get());try{rep=join(rep,other)}catch(_){throw syncError("data","La copia no corresponde a este vínculo")}
      dirty=stable(rep)!==stable(other);rev=remote.rev;publishState(materialize(rep));serial++;persist();
    }else if(remote.rev!==rev)throw syncError("server","Revisión inválida");
    if(!dirty){lastOK=new Date().toISOString();if(persist())say("ok");return}
    absorb(get());const baseSerial=serial,payload=await cryptoPack(k,rep);
    if(g!==generation)return;
    const result=await transport("write",token,rev,payload.blob);
    if(g!==generation)return;
    if(result.revoked){blocked=true;persist();say("revoked");return}
    if(result.capacity){say("capacity");persist();return}
    if(result.conflict){rev=0;continue}
    if(!Number.isSafeInteger(result.rev)||result.rev<1)throw syncError("server","Revisión inválida");
    rev=result.rev;if(baseSerial===serial)dirty=false;lastOK=new Date().toISOString();if(persist())say(dirty?"pending":"ok");if(dirty)schedule();return;
   }
   say("pending");schedule(4000);
  }catch(e){if(g===generation){say(e?.syncKind||"data");persist()}}finally{busy=false;if(g!==generation&&key&&!blocked)schedule(50)}
 }
 // Imported histories without shared replica identities are merged by maxima.
 // If the local copy would add counters to a different link, first read that
 // link's latest cloud revision. A stale exported snapshot may predate answers
 // already counted by the target link; capturing them before the read would
 // assign them a new actor and count those same answers a second time.
 function addsLegacyCounters(remote,local){
  for(const [id,q] of Object.entries(local.stats))for(const k of ["s","c"])if(pos(q[k])>pos(remote.stats[id]?.[k]))return true;
  for(const [d,x] of Object.entries(local.days))for(const k of ["mins","ans","ok","sess"])if(pos(x[k])>pos(remote.days[d]?.[k]))return true;
  return false;
 }
 function activate(nextKey,nextRep,local,mergeOld=true){
  if(!keyOK(nextKey))throw Error("Clave inválida");validate(nextRep);
  clearTimeout(timer);generation++;key=nextKey;refreshTag();rep=clone(nextRep);rev=0;dirty=true;serial++;blocked=false;lastOK=null;
  const remote=materialize(rep),combined=mergeOld?legacyMerge(remote,local):remote;
  capture(rep,remote,combined,actor,Date.now(),true);publishState(materialize(rep));persist();say("pending");schedule(50);
 }
 function restore(){
  try{const raw=storage.getItem(KEY);if(!raw){say("local");return}
   const x=JSON.parse(raw);if(!keyOK(x.key))throw Error("Clave");validate(x.rep);
   key=x.key;refreshTag();rep=x.rep;rev=Number.isSafeInteger(x.rev)?x.rev:0;dirty=!!x.dirty;blocked=!!x.blocked;lastOK=x.lastOK||null;seen=materialize(rep);
   // A previous tab may have saved local progress just before closing.
   const local=snapshot(get()),combined=legacyMerge(seen,local);
   capture(rep,seen,combined,actor,Date.now(),true);if(stable(combined)!==stable(seen))dirty=true;
   publishState(materialize(rep));persist();say(blocked?"revoked":"pending");if(!blocked)schedule(50);
  }catch(_){say("error")}
 }
 function enable(){if(key){if(blocked)throw Error("Vínculo revocado");absorb(get());return}activate(newKey(),make(get()),get(),false)}
 async function importLink(o){
  const before=generation,{key:k,replica}=await decodeLinkedBackup(o);
  if(before!==generation)throw Error("El vínculo cambió mientras se cargaba");
  if(key===k&&!blocked){
    absorb(get());const merged=join(rep,replica);rep=merged;dirty=true;serial++;publishState(materialize(rep));persist();schedule(50);return
  }
  let latest=replica,remote=null,readError=null;
  // Read before migrating local history. This does not upload anything or
  // change the active link, so a failed read leaves the existing copy intact.
  try{const {token}=await derive(k);remote=await transport("read",token,0)}catch(e){readError=e}
  if(before!==generation)throw Error("El vínculo cambió mientras se cargaba");
  if(remote?.revoked)throw syncError("data","El vínculo de esa copia fue revocado");
  if(remote?.exists===true){
    if(!remote.blob||!Number.isSafeInteger(remote.rev)||remote.rev<1)throw syncError("server","Revisión remota inválida");
    try{latest=join(replica,await cryptoUnpack(k,remote.blob))}catch(e){throw e?.syncKind?e:syncError("data","La copia no corresponde a la revisión remota")}
  }else if(remote?.exists!==false&&!readError)readError=syncError("server","No se pudo verificar el vínculo");
  if(before!==generation)throw Error("El vínculo cambió mientras se cargaba");
  const local=snapshot(get());
  // A fresh device (or an identical copy) can still recover offline. When
  // switching between two divergent histories, however, defer the migration
  // until the target link can be verified; never make duplicate counters.
  if(readError&&addsLegacyCounters(materialize(latest),local))throw syncError("mergeOffline","Conéctate a internet para combinar ambos historiales sin duplicar tus respuestas. El progreso actual no ha cambiado.");
  activate(k,latest,local,true);
 }
 async function openLink(url){
  const k=parseLink(url);if(key===k&&!blocked){schedule(50);return}
  const {token}=await derive(k),remote=await transport("read",token,0);
  if(remote.revoked||!remote.exists||!remote.blob)throw Error("Vínculo no disponible; carga el archivo original");
  const next=await cryptoUnpack(k,remote.blob);activate(k,next,get(),true);
 }
 function backup(){if(!key||blocked)throw Error("Vínculo no disponible");absorb(get());return {v:1,link:makeLink(key),replica:clone(rep)}}
 async function compactBackup(at){if(!key||blocked)throw Error("Vínculo no disponible");absorb(get());return compactFile(key,clone(rep),at)}
 function privateLink(){if(!key||blocked)throw Error("Vínculo no disponible");return makeLink(key)}
 function disconnect(clear=true){clearTimeout(timer);generation++;key=null;tag=null;rep=null;seen=null;rev=0;dirty=false;blocked=false;lastOK=null;if(clear)try{storage.removeItem(KEY)}catch(_){}say("local")}
 async function revoke(){if(!key)return;const g=generation,k=key;const {token}=await derive(k);const r=await transport("revoke",token,rev);if(g!==generation)return;if(r.revoked||r.ok){disconnect();return}throw Error("No se pudo revocar")}
 // Tabs merge persisted replica changes instead of treating a tab's local copy
 // as a new independent import. Each runtime has a unique counter component.
 function fromStorage(raw){if(!raw){if(key)disconnect(false);return}try{const x=JSON.parse(raw);if(!key||x.key!==key){if(key)disconnect(false);restore();return}validate(x.rep);const next=join(rep,x.rep);if(stable(next)===stable(rep))return;absorb(get());rep=join(rep,x.rep);dirty=true;serial++;publishState(materialize(rep));if(persist()&&!busy&&!blocked)say("pending");schedule()}catch(_){}}
 const interval=root.setInterval(()=>{if(key&&!blocked&&(typeof document==="undefined"||!document.hidden))run()},poll);
 if(root.addEventListener){root.addEventListener("online",()=>schedule(50));root.addEventListener("focus",()=>schedule(100));root.addEventListener("storage",e=>{if(e.key===KEY)fromStorage(e.newValue)});root.document?.addEventListener("visibilitychange",()=>{if(!root.document.hidden)schedule(100);else if(dirty)run()})}
 return {restore,enable,importLink,openLink,backup,compactBackup,privateLink,absorb,run,disconnect,revoke,fromStorage,close(){clearInterval(interval);clearTimeout(timer);generation++},get linked(){return !!key},get blocked(){return blocked},get info(){return {kind:lastStatus,linked:!!key,last:lastOK,tag,rev,dirty}},sameLink(o){try{return parseLink(o.link)===key}catch(_){return false}}};
}
const api={make,validate,capture,join,materialize,legacyMerge,stable,snapshot,newKey,makeLink,parseLink,linkTag,cryptoPack,cryptoUnpack,derive,compactFile,decodeLinkedBackup,controller,MAX_FILE};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.AP27Sync=api;
})(typeof window!=="undefined"?window:globalThis);
