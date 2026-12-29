// Saca el texto que el lector debe narrar, parte por parte, tal y como lo cuenta la app.
// Uso (desde la raíz del repo):  npm i playwright && npx playwright install chromium
//       node tools/lector/extraer-textos.cjs public tools/lector/textos-lecciones.json
// Salida: {"<asig>-<tema>":[[{part,text}, ...]]}  (una pista por tema; el cuaderno genera el audio)
const http=require("http"),fs=require("fs"),path=require("path");
let chromium;try{({chromium}=require("playwright"))}catch(_){console.error("Falta Playwright: npm i playwright && npx playwright install chromium");process.exit(1)}
const WEB=path.resolve(process.argv[2]||"."),OUT=process.argv[3]||"textos-lecciones.json";
const TYPES={".html":"text/html",".js":"text/javascript",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".css":"text/css",".mp3":"audio/mpeg"};
const srv=http.createServer((q,r)=>{let f=path.join(WEB,decodeURIComponent(q.url.split("?")[0]));if(!f.startsWith(WEB)){r.writeHead(403);return r.end()}
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,"index.html");
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{"Content-Type":TYPES[path.extname(f)]||"application/octet-stream"});r.end(d)})});
srv.listen(0,"127.0.0.1",async()=>{
 const url=`http://127.0.0.1:${srv.address().port}/index.html`;
 const b=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});const p=await b.newPage();p.on("pageerror",e=>console.error("ERROR en la app:",e.message));
 const subjects=JSON.parse(fs.readFileSync(path.join(WEB,"data/subjects.json"),"utf8"));
 if(!subjects.length){console.log("No hay asignaturas en data/subjects.json: nada que leer.");await b.close();srv.close();return}
 await p.goto(url);await p.waitForFunction(n=>window.LEC&&Object.keys(window.LEC).length>=n,subjects.length,{timeout:30000});
 const out={};let total=0;
 for(const s of subjects)for(const t of s.topics){
  const r=await p.evaluate(([sid,tid])=>{
   if(!window.LEC[sid]||!window.LEC[sid][tid])return null;
   document.querySelector("[data-act=closeLesson]")?.click();
   const bt=document.createElement("button");bt.dataset.act="lesson";bt.dataset.s=sid;bt.dataset.t=tid;document.body.appendChild(bt);bt.click();bt.remove();
   const sep=new Set("P H2 H3 H4 LI TR DIV SUMMARY TD TH BR".split(" "));
   const words=n=>{if(n.nodeType===3)return n.data;const v=[...n.childNodes].map(words).join("");return v+(sep.has(n.nodeName)?" ":"")};
   const root=document.querySelector(".sheet [data-read-lesson]");if(!root)return null;
   const parts=[...root.querySelectorAll("[data-narration-part]")].filter(el=>!el.querySelector("[data-narration-part]"));
   const key=sid+"-"+tid.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
   return {key,parts:parts.map(el=>({part:el.dataset.narrationPart,text:words(el).replace(/\s+/g," ").trim()})).filter(x=>x.text)};
  },[s.id,t.id]);
  if(!r){console.log("sin lección:",s.id,t.id);continue}
  if(!/^[A-Za-z0-9_-]+$/.test(r.key.split("-").slice(1).join("-")))console.warn("⚠️ id de tema con caracteres raros, el lector no lo aceptará:",t.id);
  out[r.key]=[r.parts];const n=r.parts.reduce((a,x)=>a+(x.text.match(/[\p{L}\p{N}]+/gu)||[]).length,0);total+=n;
  console.log(r.key,r.parts.length,"partes,",n,"palabras");
 }
 fs.writeFileSync(OUT,JSON.stringify(out,null,1));
 console.log(`\n${Object.keys(out).length} temas, ${total} palabras (~${(total/150/60).toFixed(1)} h de audio por voz) → ${OUT}`);
 await b.close();srv.close();
});
