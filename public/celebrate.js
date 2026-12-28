/* Aprobado · Plantilla · Animaciones de premio: alguien destruye el examen (de 10 formas distintas) y luego lo celebra.
   Uso: examParty({title:"¡Premio!", sub:"Disfruta: …", label:"ORTODONCIA 4"}). Toca la pantalla para cerrar. */
(function(){
"use strict";
const MODES={
  tear:{n:"Hecho trizas",e:"✂️",d:2.7},
  fire:{n:"A la hoguera",e:"🔥",d:3.1},
  shred:{n:"Trituradora",e:"🗑️",d:3.0},
  ball:{n:"Triple a la papelera",e:"🏀",d:2.9},
  plane:{n:"Avión de papel",e:"✈️",d:3.3},
  karate:{n:"Patada voladora",e:"🥋",d:2.7},
  rocket:{n:"Al espacio",e:"🚀",d:3.3},
  laser:{n:"Mirada láser",e:"😎",d:2.9},
  dino:{n:"Se lo come un dinosaurio",e:"🦖",d:3.3},
  anvil:{n:"Yunque desde el cielo",e:"⚒️",d:2.8}
};
const KEYS=Object.keys(MODES);
const BAG="study-template-v1-party";
// Bolsa barajada: no se repite ninguna hasta haber visto todas.
function pickMode(allowed){
  const pool=Array.isArray(allowed)&&allowed.some(k=>MODES[k])?KEYS.filter(k=>allowed.includes(k)):KEYS.slice();
  let bag=[],previous=[];try{bag=JSON.parse(localStorage.getItem(BAG)||"[]").filter(k=>pool.includes(k));previous=JSON.parse(localStorage.getItem(BAG+"-allowed")||"[]")}catch(_){}
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  // Give a newly unlocked animation priority without repeating one still in
  // the existing rotation; never draw a locked animation.
  if(!Array.isArray(previous))previous=[];const newly=pool.filter(k=>!previous.includes(k)&&!bag.includes(k));
  if(previous.length&&newly.length)bag=shuffle(newly).concat(bag);
  if(!bag.length)bag=shuffle(pool.slice());
  const m=bag.shift();try{localStorage.setItem(BAG,JSON.stringify(bag));localStorage.setItem(BAG+"-allowed",JSON.stringify(pool))}catch(_){}return m;
}
// Citas sobre perseverancia, calma, tormenta y recompensa (sobre todo estoicas), con su fuente.
const QUOTES=[
  ["Unas cosas dependen de nosotros y otras no.","Epicteto","Manual, 1"],
  ["La mente no es un vaso que llenar, sino un fuego que encender.","Plutarco"],
  ["Sé el acantilado: las olas rompen y tú sigues en pie.","Marco Aurelio"],
  ["El alma se tiñe del color de sus pensamientos.","Marco Aurelio"],
  ["No obres como si fueras a vivir mil años; obra como si el fin estuviera muy cerca.","Marco Aurelio"],
  ["Al piloto se le conoce en la tormenta.","Séneca"],
  ["Enseñando se aprende.","Séneca"],
  ["Sufrimos más en la imaginación que en la realidad.","Séneca"],
  ["No hay camino fácil de la tierra a las estrellas.","Séneca"],
  ["No es difícil y por eso no te atreves: es difícil porque no te atreves.","Séneca"],
  ["Mientras aplazas, la vida pasa.","Séneca"],
  ["Ningún viento es bueno para quien no sabe adónde va.","Séneca"],
  ["No te perturban las cosas, sino lo que opinas de ellas.","Epicteto"],
  ["Nada grande nace de golpe: primero la flor, luego el fruto.","Epicteto"],
  ["Nadie aprende lo que cree que ya sabe.","Epicteto"],
  ["La raíz del estudio es amarga; su fruto, dulce.","Aristóteles"],
  ["Lo que no me mata me hace más fuerte.","Nietzsche"],
  ["Hay que llevar caos dentro para dar a luz una estrella danzante.","Nietzsche"],
  ["La gota perfora la piedra.","Ovidio"],
  ["Un viaje de mil leguas empieza con un paso.","Lao Tse"],
  ["Equivocarse y no corregirse: ese es el verdadero error.","Confucio"],
  ["No tenemos poco tiempo: perdemos mucho.","Séneca","Sobre la brevedad de la vida, 1.3"],
  ["Di primero quién quieres ser; luego haz lo que toque.","Epicteto","Disertaciones, III.23.1"],
  ["Acomete lo difícil por donde es fácil.","Lao Tse","Tao Te Ching, 63"],
  ["Lo que hay que aprender a hacer se aprende haciéndolo.","Aristóteles","Ética a Nicómaco, II.1 (1103a-b)"],
  ["Todo lo excelso es tan difícil como raro.","Spinoza","Ética, V, proposición 42, escolio"],
  ["Nada grande se ha hecho en el mundo sin pasión.","Hegel","Lecciones sobre la filosofía de la historia, Introducción"],
  ["La vida es breve; el arte, largo.","Hipócrates","Aforismos, I.1 (arte = oficio médico)"],
  ["Lo que estorba el camino se convierte en camino.","Marco Aurelio","Meditaciones, V.20"],
  ["Que algo te cueste no significa que sea imposible.","Marco Aurelio","Meditaciones, VI.19 (paráfrasis)"],
  ["Excava en tu interior: ahí está la fuente del bien.","Marco Aurelio","Meditaciones, VII.59"],
  ["Quien vence a otros es fuerte; quien se vence a sí mismo, poderoso.","Lao Tse","Tao Te Ching, 33"],
  ["Quien tiene un porqué soporta casi cualquier cómo.","Nietzsche","Crepúsculo de los ídolos, Sentencias y flechas, 12"],
  ["Una vida sin examen no merece ser vivida.","Sócrates (según Platón)","Apología de Sócrates, 38a"],
  ["El asombro es el principio de la filosofía.","Platón","Teeteto, 155d"],
  ["Todos los hombres desean por naturaleza saber.","Aristóteles","Metafísica, I.1 (980a)"],
  ["Aprender y practicar lo aprendido, ¿no es una alegría?","Confucio","Analectas, I.1"],
  ["Estudiar sin pensar es inútil; pensar sin estudiar, peligroso.","Confucio","Analectas, II.15"],
  ["Saber lo que sabes y lo que no sabes: eso es saber.","Confucio","Analectas, II.17"],
  ["Si quieres progresar, acepta parecer ignorante.","Epicteto","Manual, 13"],
  ["No basta con tener buen ingenio; lo principal es aplicarlo bien.","Descartes","Discurso del método, primera parte"],
  ["El conocimiento es poder.","Francis Bacon","Meditationes Sacrae, De Haeresibus (1597)"],
  ["Ten el valor de usar tu propio entendimiento.","Kant","Respuesta a la pregunta: ¿Qué es la Ilustración? (1784)"],
  ["Aprender a vivir lleva toda la vida.","Séneca","Sobre la brevedad de la vida, 7.3"],
  ["Largo es el camino de los preceptos; corto, el de los ejemplos.","Séneca","Cartas a Lucilio, 6.5"],
  ["No discutas más cómo debe ser un hombre bueno: sélo.","Marco Aurelio","Meditaciones, X.16"],
  ["Aprender muchas cosas no enseña a entender.","Heráclito","Fragmento DK 22 B40"],
  ["El carácter es el destino.","Heráclito","Fragmento DK 22 B119 (traducción tradicional de daímon)"],
  ["Si no esperas lo inesperado, no lo encontrarás.","Heráclito","Fragmento DK 22 B18"],
  ["La vida se entiende hacia atrás, pero se vive hacia delante.","Kierkegaard","Diario JJ:167, 1843 (paráfrasis abreviada)"]
];
// Las traducciones españolas de las citas nuevas son libres, con referencia a la obra original.
const QBAG="study-template-v1-quotes-v2";
function pickQuote(){let bag=[];try{bag=JSON.parse(localStorage.getItem(QBAG)||"[]").filter(i=>QUOTES[i])}catch(_){}
  if(!bag.length){bag=QUOTES.map((_,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
  const q=bag.shift();try{localStorage.setItem(QBAG,JSON.stringify(bag))}catch(_){}return QUOTES[q]}
const TAUNTS=["¿¡Tú otra vez!?","Se acabó lo nuestro","No te tengo miedo","Ya no mandas tú","Esto es personal","Adiós para siempre"];
const TITLES=["¡APROBADO!","¡Libre!","¡Toma ya!","¡Fuera examen!","¡A celebrarlo!"];
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const eo=t=>1-Math.pow(1-clamp(t),3),ei=t=>Math.pow(clamp(t),2),eio=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const back=t=>{t=clamp(t);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const W=330,H=540,GROUND=430;
// Reviewed, original scenic asset in Aprobado's public content bucket.
const SNOW_URL="media/forest-winter-dusk-v1.webp";
const loadScenery=()=>{try{const x=localStorage.getItem("study-template-visual-quality-v1");if((x===null||Number(x)>=7)&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const im=new Image();im.decoding="async";im.fetchPriority="low";im.src=SNOW_URL}}catch(_){}};
if(typeof requestIdleCallback==="function")requestIdleCallback(loadScenery,{timeout:2200});else setTimeout(loadScenery,800);
const scenicHash=(i,s)=>{let n=Math.imul(i+1,374761393)+Math.imul(s+1,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const SNOW_PATTERNS=new Map();
function snowPattern(front){
  const key=front?1:0;if(SNOW_PATTERNS.has(key))return SNOW_PATTERNS.get(key);
  const size=front?512:640,count=front?13:39,parts=[];
  const fmt=v=>Math.round(v*100)/100;
  for(let i=0;i<count;i++){
    const n=i+(front?1000:0),z=scenicHash(n,1),x=scenicHash(n,2)*size,y=scenicHash(n,3)*size;
    const vx=(front?14:7)+scenicHash(n,4)*(front?25:13),vy=(front?26:13)+z*(front?26:19),r=(front?.75:.45)+z*(front?1.0:.52);
    const a=fmt((front?.25:.14)+z*(front?.26:.17)),color=front?"#edf7ff":"#cddfe9";
    for(const X of [x-size,x,x+size])for(const Y of [y-size,y,y+size]){
      if(X<-4||X>size+4||Y<-4||Y>size+4)continue;
      parts.push(`<g opacity="${a}" fill="${color}" stroke="${color}"><path d="M${fmt(X)} ${fmt(Y)}L${fmt(X-vx*.045)} ${fmt(Y-vy*.045)}" stroke-width="${fmt(r*1.35)}" stroke-linecap="round"/><circle cx="${fmt(X)}" cy="${fmt(Y)}" r="${fmt(r*.54)}" stroke="none"/></g>`);
    }
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${parts.join("")}</svg>`;
  const pattern={size,url:'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'};SNOW_PATTERNS.set(key,pattern);return pattern;
}
const SKIN="#f2c29b",HAIR="#3b2a20",COAT="#f4f7fb",INK="#141a24",PANTS="#2b3a55";

function accent(){try{const v=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();return v||"#19e6d6"}catch(_){return "#19e6d6"}}

window.examParty=function(opts){
  opts=opts||{};
  if(document.querySelector(".xparty"))return true;
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return false;
  const allowed=Array.isArray(opts.allowedModes)?opts.allowedModes.filter(k=>MODES[k]):KEYS;if(!allowed.length)return false;const mode=opts.mode&&allowed.includes(opts.mode)?opts.mode:pickMode(allowed),M=MODES[mode];
  // Share the educational illustrations' quality setting. A seed is accepted
  // only for deterministic visual QA; selection and ordinary play stay random.
  let LEVEL=9;try{const x=localStorage.getItem("study-template-visual-quality-v1");if(x!==null&&/^\d$/.test(x))LEVEL=Number(x)}catch(_){}
  let seed=Number.isFinite(opts.visualSeed)?opts.visualSeed>>>0:Array.from(mode+"|"+String(opts.label||"EXAMEN")).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261);
  const random=()=>{if(seed===null)return Math.random();seed=(seed+0x6D2B79F5)>>>0;let z=seed;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return ((z^z>>>14)>>>0)/4294967296};
  const rnd=(a,b)=>a+random()*(b-a),pick=a=>a[Math.floor(random()*a.length)];
  const ACC=accent(),COLORS=[ACC,"#f5b942","#ff5ea8","#7cff6b","#8a7dff","#ff7a45"];
  const title=opts.title||pick(TITLES),sub=opts.sub||"",label=(opts.label||"EXAMEN").toUpperCase().slice(0,18);
  const quote=pickQuote(),taunt=pick(TAUNTS),dance=pick(["jump","spin","wave"]);
  const T0=.75,T1=T0+M.d,TEND=T1+4.4;

  const ov=document.createElement("div");ov.className="xparty";ov.dataset.animationMode=mode;ov.dataset.visualLevel=String(LEVEL);ov.dataset.sceneBackground="studio";
  ov.setAttribute("role","dialog");ov.setAttribute("aria-label",title+(sub?". "+sub:"")+". «"+quote[0]+"» "+quote[1]);
  ov.style.cssText="position:fixed;inset:0;z-index:9999;background:#06090e;touch-action:none;cursor:pointer;overflow:hidden;opacity:0;transition:opacity .25s";
  const cv=document.createElement("canvas");cv.style.cssText="position:absolute;inset:0;width:100%;height:100%";
  const hint=document.createElement("div");hint.textContent="Toca para cerrar ✕";
  hint.style.cssText="position:absolute;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));text-align:right;color:#9aa6b8;font:600 13px system-ui,sans-serif;opacity:0;transition:opacity .4s";
  // Level 7 introduces the image as a separate layer. Levels 8–9 add
  // deterministic snow in screen space; the character and timing are unchanged.
  let forestReady=false;
  if(LEVEL>=7){
    const im=document.createElement("img");im.setAttribute("data-snow-bg","");im.alt="";im.setAttribute("aria-hidden","true");im.decoding="async";
    im.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;opacity:0;pointer-events:none;transition:opacity .32s ease;filter:saturate(.91) contrast(1.02)";
    const tint=document.createElement("div");tint.setAttribute("aria-hidden","true");tint.style.cssText="position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .32s;background:radial-gradient(ellipse at 50% 48%,rgba(7,22,32,.08) 5%,rgba(6,17,26,.36) 68%,rgba(4,11,18,.55) 100%),linear-gradient(180deg,rgba(5,14,23,.28),transparent 25%,transparent 72%,rgba(5,14,23,.40))";
    const ready=()=>{if(!im.naturalWidth)return;forestReady=true;ov.dataset.sceneBackground="snowy-forest";im.style.opacity="1";tint.style.opacity="1"};
    im.addEventListener("load",ready,{once:true});im.addEventListener("error",()=>{forestReady=false;ov.dataset.sceneBackground="studio";im.style.opacity="0";tint.style.opacity="0"},{once:true});
    im.src=SNOW_URL;if(im.complete&&im.naturalWidth)ready();ov.append(im,tint)
  }
  const snowLayers=[0,1].map(()=>{const el=document.createElement("div");el.setAttribute("aria-hidden","true");el.style.cssText="position:absolute;pointer-events:none;opacity:0;background-repeat:repeat";return el});
  ov.append(snowLayers[0],cv,snowLayers[1],hint);document.body.appendChild(ov);requestAnimationFrame(()=>ov.style.opacity="1");
  const raster=cv.getContext("2d");let c=raster;
  // Intermediate 60Hz simulation steps retain all seeded effects and poses but
  // skip raster commands; only the last step of a browser frame paints.
  const noop=()=>{},emptyGradient={addColorStop:noop},sim={createRadialGradient:()=>emptyGradient,createLinearGradient:()=>emptyGradient};
  for(const name of ["arc","arcTo","beginPath","clearRect","clip","closePath","ellipse","fill","fillRect","fillText","lineTo","moveTo","quadraticCurveTo","rect","restore","rotate","save","scale","setTransform","stroke","strokeRect","strokeText","translate"])sim[name]=noop;
  sim.measureText=txt=>({width:String(txt).length*8});
  let cw=0,ch=0,k=1,ox=0,oy=0,canvasForest=false,scaleBudget=1,slowFrames=0;let holdTimer=null;
  function size(){
    if(holdTimer!==null)return;
    const fullW=ov.clientWidth,fullH=ov.clientHeight;ch=fullH;k=Math.min(fullW/W,ch/H);
    // The full-screen forest and weather are independent layers. On a wide screen,
    // the animated foreground only needs the action area (with generous spill room).
    canvasForest=forestReady;cw=canvasForest?Math.min(fullW,Math.ceil((W+260)*k)):fullW;
    cv.style.left=((fullW-cw)/2)+"px";cv.style.right="auto";cv.style.width=cw+"px";cv.style.height=ch+"px";
    const d=Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(1500000/Math.max(1,cw*ch)))*scaleBudget;
    cv.width=Math.max(1,Math.round(cw*d));cv.height=Math.max(1,Math.round(ch*d));c.setTransform(d,0,0,d,0,0);ox=(cw-W*k)/2;oy=(ch-H*k)/2;
  }
  size();window.addEventListener("resize",size);

  let closed=false,t=0,last=null;
  function close(){if(closed)return;closed=true;if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null}window.removeEventListener("resize",size);document.removeEventListener("keydown",key);ov.style.opacity="0";setTimeout(()=>ov.remove(),260);if(opts.onClose)try{opts.onClose()}catch(_){}}
  function key(e){if(e.key==="Escape"||e.key===" "||e.key==="Enter"){e.preventDefault();close()}}
  ov.addEventListener("click",()=>{if(t>.9)close()});document.addEventListener("keydown",key);

  // Cache only small transparent surfaces; no full-motion frame strip or downloads.
  // Sprites are local to the celebration (including its personalized exam label).
  const sprites=new Map();
  function sprite(id,w,h,draw,res=2){
    let im=sprites.get(id);if(im)return im;
    im=document.createElement("canvas");im.width=Math.ceil(w*res);im.height=Math.ceil(h*res);
    const previous=c;try{c=im.getContext("2d");c.scale(res,res);draw(w,h)}finally{c=previous}
    sprites.set(id,im);return im;
  }
  function glowOrb(col){
    return sprite("flame:"+col,64,64,()=>{
      const g=c.createRadialGradient(32,32,12,32,32,31);
      g.addColorStop(0,col);g.addColorStop(.48,col);g.addColorStop(.72,"rgba(255,157,57,.22)");g.addColorStop(1,"rgba(255,157,57,0)");
      c.fillStyle=g;c.fillRect(0,0,64,64);
    },1);
  }
  function glowStreak(col){
    return sprite("spark:"+col,48,20,()=>{
      c.lineCap="round";c.strokeStyle=col;
      for(const [w,a] of [[11,.08],[7,.16],[4.5,.30],[2.5,1]]){c.globalAlpha=a;c.lineWidth=w;c.beginPath();c.moveTo(8,10);c.lineTo(40,10);c.stroke()}
    },2);
  }
  function textSprite(txt,font,fill,outline,width,gradient){
    const id=JSON.stringify(["text",txt,font,fill,outline,width,!!gradient]);
    let cached=sprites.get(id);if(cached)return cached;
    // Always use real text metrics, never the cheap simulation context.
    const real=c;c=raster;c.save();c.font=font;const m=c.measureText(txt);c.restore();c=real;
    const px=Number((font.match(/(\d+(?:\.\d+)?)px/)||[])[1])||20,tw=Math.ceil(m.width+width*2+8),th=Math.ceil(px*2.7+width*2+8),base=th/2+px*.30;
    const im=sprite(id,tw,th,()=>{
      c.font=font;c.textAlign="center";c.textBaseline="alphabetic";c.lineJoin="round";
      if(outline&&width){c.lineWidth=width;c.strokeStyle=outline;c.strokeText(txt,tw/2,base)}
      if(gradient){const gr=c.createLinearGradient(0,base-30,0,base+10);gr.addColorStop(0,"#fff6b0");gr.addColorStop(1,"#ffb627");c.fillStyle=gr}else c.fillStyle=fill;
      c.fillText(txt,tw/2,base);
    });
    // store logical dimensions and baseline alongside the raster
    im.logicalWidth=tw;im.logicalHeight=th;im.baseline=base;return im;
  }
  function cachedText(txt,x,y,font,fill,outline="",width=0,gradient=false){
    if(c===sim)return;
    const im=textSprite(txt,font,fill,outline,width,gradient);
    c.drawImage(im,x-im.logicalWidth/2,y-im.baseline,im.logicalWidth,im.logicalHeight);
  }
  // ---------- partículas ----------
  const P=[];const fired={};const once=(id,f)=>{if(!fired[id]){fired[id]=1;f()}};
  function add(o){P.push(Object.assign({vx:0,vy:0,g:0,rot:0,vr:0,age:0,life:1,s:4,a:1,drag:0},o))}
  function burst(x,y,n,o){for(let i=0;i<n;i++){const an=rnd(0,Math.PI*2),sp=rnd(o.min||60,o.max||260);add(Object.assign({x,y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,rot:rnd(0,6),vr:rnd(-8,8),c:pick(COLORS),life:rnd(.7,1.4)},typeof o.f==="function"?o.f(i):o.p||{}))}}
  function paperBits(x,y,n,sp){for(let i=0;i<n;i++){const an=rnd(-Math.PI,0),v=rnd(40,sp||220);add({t:"bit",x:x+rnd(-20,20),y:y+rnd(-25,25),vx:Math.cos(an)*v,vy:Math.sin(an)*v,g:340,drag:1.6,floor:1,rot:rnd(0,6),vr:rnd(-9,9),s:rnd(6,13),life:rnd(1.6,2.6)})}}
  function stepP(dt){for(let i=P.length-1;i>=0;i--){const p=P[i];p.age+=dt;if(p.age>=p.life){P.splice(i,1);continue}
    const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vy*=dr;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.floor&&p.y>GROUND-2){p.y=GROUND-2;p.vy=0;p.vx*=.5;p.vr*=.5}}}
  function drawP(){for(const p of P){if(p.x<(-ox/k)-60||p.x>(cw-ox)/k+60||p.y<(-oy/k)-60||p.y>(ch-oy)/k+60)continue;const f=p.age/p.life;
    if(p.t==="flame"&&LEVEL>=6){const r=p.s*(1-f*.7);c.globalCompositeOperation="lighter";c.globalAlpha=.85*(1-f);const im=glowOrb(f<.3?"#fff3a6":f<.6?"#ffb13b":"#ff5a2a");c.drawImage(im,p.x-r*2,p.y-r*2,r*4,r*4);c.globalCompositeOperation="source-over";c.globalAlpha=1;continue}
    if(p.t==="smoke"){c.globalAlpha=.35*(1-f);c.fillStyle=p.c||"#8b93a1";c.beginPath();c.arc(p.x,p.y,p.s*(1+f*1.6),0,7);c.fill();c.globalAlpha=1;continue}
    c.save();c.translate(p.x,p.y);c.rotate(p.rot);
    if(p.t==="bit"){c.scale(Math.cos(p.age*7+p.s),1);c.globalAlpha=1-ei(seg(f,.75,1));c.fillStyle="#fbfbf7";c.strokeStyle="#c8ccd4";c.lineWidth=.8;c.fillRect(-p.s/2,-p.s*.6,p.s,p.s*1.2);c.strokeRect(-p.s/2,-p.s*.6,p.s,p.s*1.2)}
    else if(p.t==="conf"){c.scale(Math.cos(p.age*8+p.s),1);c.fillStyle=p.c;c.globalAlpha=1-ei(seg(f,.8,1));c.fillRect(-4,-6,8,12)}
    else if(p.t==="flame"){c.globalCompositeOperation="lighter";const r=p.s*(1-f*.7);c.globalAlpha=.85*(1-f);c.fillStyle=f<.3?"#fff3a6":f<.6?"#ffb13b":"#ff5a2a";c.beginPath();c.arc(0,0,r,0,7);c.fill()}
    else if(p.t==="ash"){c.globalAlpha=1-f;c.fillStyle=f<.3?"#ff8a3a":"#3a3a3a";c.fillRect(-1.5,-1.5,3,3)}
    else if(p.t==="spark"){c.globalCompositeOperation="lighter";c.globalAlpha=1-f;c.strokeStyle=p.c;if(LEVEL>=6){const dx=-p.vx*.04,dy=-p.vy*.04,L=Math.max(.5,Math.hypot(dx,dy));c.rotate(Math.atan2(dy,dx));c.drawImage(glowStreak(p.c),-L*.25,-10,L*1.5,20)}else{c.lineWidth=2.5;c.lineCap="round";c.beginPath();c.moveTo(0,0);c.lineTo(-p.vx*.04,-p.vy*.04);c.stroke()}}
    else if(p.t==="strip"){c.globalAlpha=1-ei(seg(f,.85,1));c.fillStyle="#fbfbf7";c.strokeStyle="#c8ccd4";c.lineWidth=.6;c.fillRect(-2,-11,4,22);c.strokeRect(-2,-11,4,22)}
    else if(p.t==="pix"){c.globalAlpha=1-f;c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/2,p.s,p.s)}
    else if(p.t==="heart"){c.globalAlpha=1-f;c.font=`${p.s}px system-ui`;c.textAlign="center";c.fillText(p.e||"⭐",0,0)}
    c.restore()}}

  // ---------- materiales 2D ----------
  const mix=(color,t)=>{if(!/^#[0-9a-f]{6}$/i.test(color))return color;const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));return "rgb("+rgb.map(x=>Math.round(x+(t>=0?255-x:x)*t)).join(",")+")"};
  function material(color,x1,y1,x2,y2,gloss=false){
    if(LEVEL<2||!/^#[0-9a-f]{6}$/i.test(color))return color;
    const g=c.createLinearGradient(x1,y1,x2,y2);
    g.addColorStop(0,mix(color,LEVEL>=3?.25:.12));
    if(LEVEL>=5&&gloss)g.addColorStop(.24,mix(color,.58));
    g.addColorStop(.55,color);g.addColorStop(1,mix(color,LEVEL>=3?-.29:-.12));return g;
  }
  function roundMaterial(color,x,y,r){
    if(LEVEL<2)return color;
    const g=c.createRadialGradient(x-r*.28,y-r*.32,0,x,y,r);
    g.addColorStop(0,mix(color,.5));g.addColorStop(.45,color);g.addColorStop(1,mix(color,LEVEL>=3?-.35:-.15));return g;
  }
  // ---------- dibujo ----------
  function rr(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  // Hoja de examen centrada en (0,0), 64×84.
  function paperBody(){
    c.fillStyle=material("#fbfbf7",-32,-42,32,42,true);c.strokeStyle="#9aa3b2";c.lineWidth=1.2;rr(-32,-42,64,84,3);c.fill();c.stroke();
    c.fillStyle="#d83b3b";c.font="800 9.5px system-ui,sans-serif";c.textAlign="center";c.fillText("EXAMEN",0,-29);
    c.fillStyle="#5b6577";c.font="700 5.2px system-ui,sans-serif";c.fillText(label,0,-21);
    c.strokeStyle="#c6ccd6";c.lineWidth=1.3;for(let i=0;i<6;i++){c.beginPath();c.moveTo(-22,-12+i*9);c.lineTo(i%2?14:20,-12+i*9);c.stroke()}
    c.strokeStyle="#d83b3b";c.lineWidth=1.8;c.lineCap="round";[[-26,-13],[-26,5],[-26,23]].forEach(([x,y])=>{c.beginPath();c.moveTo(x,y-3);c.lineTo(x+5,y+2);c.moveTo(x+5,y-3);c.lineTo(x,y+2);c.stroke()});
    c.save();c.rotate(-.25);c.strokeStyle="#d83b3b";c.lineWidth=1.6;c.beginPath();c.arc(14,26,10,0,7);c.stroke();c.fillStyle="#d83b3b";c.font="800 8px system-ui";c.fillText("0,5",14,29);c.restore()}
  function paper(x,y,rot,sc,o){if(c===sim)return;o=o||{};c.save();c.translate(x,y);c.rotate(rot||0);c.scale(sc||1,(sc||1)*(o.sy||1));
    if(o.clip){c.beginPath();o.clip();c.clip()}
    const im=sprite("paper",72,92,()=>{c.translate(36,46);paperBody()},3);c.drawImage(im,-36,-46,72,92);
    if(o.char){c.globalAlpha=o.char;c.fillStyle="#2a1d14";rr(-32,-42,64,84,3);c.fill()}c.restore()}
  function jag(x0,y0,x1,y1,n,amp,seed){const pts=[];for(let i=0;i<=n;i++){const u=i/n;pts.push([lerp(x0,x1,u)+(i&&i<n?Math.sin(i*12.9+seed)*amp:0),lerp(y0,y1,u)+(i&&i<n?Math.cos(i*7.3+seed)*amp:0)])}return pts}
  const TEAR=jag(0,-46,0,46,9,4,1);
  function halfClip(side){return ()=>{c.moveTo(side*40,-48);TEAR.forEach(p=>c.lineTo(p[0],p[1]));c.lineTo(side*40,48);c.closePath()}}
  const DIAG=jag(-40,-30,40,30,8,4,3);
  function diagClip(side){return ()=>{c.moveTo(-40,side<0?-50:50);c.lineTo(-40,-30);DIAG.forEach(p=>c.lineTo(p[0],p[1]));c.lineTo(40,side<0?-50:50);c.closePath()}}
  function ball(x,y,r,rot){c.save();c.translate(x,y);c.rotate(rot||0);c.fillStyle=roundMaterial("#f1f1ea",0,0,r);c.strokeStyle="#9aa3b2";c.lineWidth=1.2;c.beginPath();for(let i=0;i<12;i++){const a=i/12*Math.PI*2,rr2=r*(i%2?.86:1.04);c.lineTo(Math.cos(a)*rr2,Math.sin(a)*rr2)}c.closePath();c.fill();c.stroke();
    c.strokeStyle="#b9c0cb";c.beginPath();c.moveTo(-r*.5,-r*.2);c.lineTo(r*.1,r*.1);c.lineTo(r*.4,-r*.4);c.moveTo(-r*.2,r*.5);c.lineTo(r*.2,r*.15);c.stroke();c.restore()}

  // Personaje con bata. Ángulos: 0 = hacia abajo, +π/2 = hacia la derecha, π = arriba.
  function limb(x,y,a,L,col,w){const ex=x+Math.sin(a)*L,ey=y+Math.cos(a)*L;c.lineCap="round";c.strokeStyle=INK;c.lineWidth=w+3.5;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();c.strokeStyle=material(col,x-w/2,y-w/2,x+w/2,y+w/2);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();return [ex,ey]}
  function guy(o){
    const s=o.s||1;c.save();c.translate(o.x,o.y);c.rotate(o.tilt||0);c.scale(s*(o.fx||1),s*(o.sq||1));
    const lL=limb(-8,-50,o.lL||0,48,PANTS,9),lR=limb(8,-50,o.lR||0,48,PANTS,9);
    [lL,lR].forEach(([x,y],i)=>{c.fillStyle=INK;c.beginPath();c.ellipse(x+(i?4:-4),y+2,9,5,0,0,7);c.fill()});
    // bata
    c.fillStyle=material(COAT,-20,-104,24,-44,true);c.strokeStyle=INK;c.lineWidth=2.2;c.beginPath();c.moveTo(-19,-104);c.lineTo(19,-104);c.lineTo(24,-44);c.lineTo(-24,-44);c.closePath();c.fill();c.stroke();
    c.fillStyle=ACC;c.beginPath();c.moveTo(-8,-104);c.lineTo(8,-104);c.lineTo(0,-86);c.closePath();c.fill();
    c.strokeStyle="#c3cad6";c.lineWidth=1.5;c.beginPath();c.moveTo(0,-86);c.lineTo(0,-46);c.stroke();
    c.fillStyle="#c3cad6";c.fillRect(8,-80,9,7);
    const hl=limb(-17,-99,o.aL==null?.15:o.aL,40,COAT,9),hr=limb(17,-99,o.aR==null?-.15:o.aR,40,COAT,9);
    [hl,hr].forEach(([x,y])=>{c.fillStyle=roundMaterial(SKIN,x,y,5.5);c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(x,y,5.5,0,7);c.fill();c.stroke()});
    // cabeza
    c.save();c.translate(0,-128);c.rotate(o.hTilt||0);
    c.fillStyle=roundMaterial(SKIN,0,0,23);c.strokeStyle=INK;c.lineWidth=2.4;c.beginPath();c.arc(0,0,23,0,7);c.fill();c.stroke();
    c.fillStyle=material(HAIR,-23,-24,23,5);c.beginPath();c.arc(0,-3,23.5,Math.PI*1.03,Math.PI*1.97);c.quadraticCurveTo(10,-14,-4,-12);c.quadraticCurveTo(-14,-10,-23,-5);c.fill();
    const m=o.mood||"angry";c.strokeStyle=INK;c.fillStyle=INK;c.lineCap="round";c.lineWidth=2.6;
    if(o.shades){c.fillStyle="#0d0f14";rr(-17,-6,14,9,3);c.fill();rr(3,-6,14,9,3);c.fill();c.fillRect(-4,-4,8,2.5);c.fillStyle="rgba(255,255,255,.5)";c.fillRect(-14,-4,4,2);c.fillRect(6,-4,4,2)}
    else if(m==="happy"){c.beginPath();c.arc(-8,0,4.5,Math.PI*1.1,Math.PI*1.9);c.stroke();c.beginPath();c.arc(8,0,4.5,Math.PI*1.1,Math.PI*1.9);c.stroke()}
    else{c.beginPath();c.arc(-8,1,2.8,0,7);c.arc(8,1,2.8,0,7);c.fill()}
    if(m==="angry"&&!o.shades){c.lineWidth=2.8;c.beginPath();c.moveTo(-14,-9);c.lineTo(-3,-5);c.moveTo(14,-9);c.lineTo(3,-5);c.stroke()}
    if(m==="happy"){c.fillStyle="#7a1f2b";c.beginPath();c.arc(0,8,9,0,Math.PI);c.closePath();c.fill();c.stroke();c.fillStyle="#ff8fa3";c.beginPath();c.arc(0,13,4,0,Math.PI);c.fill();
      c.fillStyle="rgba(255,120,120,.35)";c.beginPath();c.arc(-15,8,4.5,0,7);c.arc(15,8,4.5,0,7);c.fill()}
    else if(m==="evil"){c.lineWidth=2.4;c.beginPath();c.moveTo(-9,9);c.quadraticCurveTo(0,16,10,8);c.stroke()}
    else if(m==="shock"){c.beginPath();c.ellipse(0,11,4,5.5,0,0,7);c.fillStyle="#7a1f2b";c.fill();c.stroke()}
    else{c.lineWidth=2.6;c.beginPath();c.moveTo(-7,12);c.quadraticCurveTo(0,8,7,12);c.stroke()}
    c.restore();c.restore();
    const tr=(p)=>{const cs=Math.cos(o.tilt||0),sn=Math.sin(o.tilt||0),X=p[0]*s*(o.fx||1),Y=p[1]*s*(o.sq||1);return [o.x+X*cs-Y*sn,o.y+X*sn+Y*cs]};
    return {hl:tr(hl),hr:tr(hr),head:tr([0,-128])};
  }
  function bubble(x,y,txt,a){if(a<=0)return;c.save();c.globalAlpha=a;c.font="800 15px system-ui,sans-serif";const w=c.measureText(txt).width+22;
    c.fillStyle="#fff";c.strokeStyle=INK;c.lineWidth=2.5;rr(x-w/2,y-34,w,30,14);c.fill();c.stroke();c.beginPath();c.moveTo(x-12,y-5);c.lineTo(x-20,y+8);c.lineTo(x-2,y-5);c.fill();
    c.fillStyle=INK;c.textAlign="center";c.fillText(txt,x,y-14);c.restore()}
  function pop(x,y,txt,u,col,sz){if(u<=0||u>=1)return;c.save();c.translate(x,y);const sc=back(seg(u,0,.25));c.scale(sc,sc);c.rotate(-.08);c.globalAlpha=1-ei(seg(u,.75,1));
    cachedText(txt,0,0,`900 ${sz||30}px system-ui,sans-serif`,col||"#ffd23f",INK,7);c.restore()}
  function star(x,y,r,n,col){c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2,rr2=i%2?r*.45:r;c.lineTo(Math.cos(a)*rr2,Math.sin(a)*rr2)}c.closePath();c.fill();c.stroke();c.restore()}

  const GX=118,G0={x:GX,y:GROUND};
  const holdPose=(u)=>({...G0,aL:.75,aR:-.75,mood:"angry",tilt:Math.sin(u*60)*.012});
  const held=(g)=>[ (g.hl[0]+g.hr[0])/2, (g.hl[1]+g.hr[1])/2-6 ];

  // ---------- destrucciones (u = segundos desde el inicio de la destrucción) ----------
  const D={
    tear(u){
      const pull=eio(seg(u,.15,.8)),gap=pull*16;
      const g=guy({...G0,aL:lerp(.75,1.6,pull),aR:lerp(-.75,-1.6,pull),mood:u<.8?"angry":"evil",sq:1-Math.sin(seg(u,.1,.8)*Math.PI)*.03});
      const fly=seg(u,.8,1.35),[px,py]=[GX,G0.y-80];
      if(fly<1){for(const sd of [-1,1]){paper(px+sd*(gap+eo(fly)*90),py-eo(fly)*60+ei(fly)*30,sd*(pull*.15+fly*2.5),1,{clip:halfClip(sd)})}}
      if(u>1.35)once("bits",()=>{paperBits(px-90,py-40,26,240);paperBits(px+90,py-40,26,240)});
      if(u>.35&&u<.8&&random()<.5)add({t:"bit",x:px+rnd(-3,3),y:py+rnd(-40,40),vx:rnd(-30,30),vy:rnd(-40,10),g:260,s:rnd(3,5),life:.8});
      pop(GX+30,G0.y-200,"¡RAAAS!",seg(u,.55,1.6),"#ffd23f",34);
    },
    fire(u){
      const g=guy({...G0,aL:.25,aR:1.25,mood:"evil",hTilt:.08});
      const [hx,hy]=g.hr;const px=hx+40,py=hy-20,b=eio(seg(u,.5,2.4));
      // mechero
      const lx=px-4,ly=py+78;c.fillStyle="#d83b3b";c.strokeStyle=INK;c.lineWidth=2;rr(lx-5,ly-22,10,20,2);c.fill();c.stroke();c.fillStyle="#9aa3b2";c.fillRect(lx-5,ly-26,10,5);
      if(u<2.6){c.save();c.globalCompositeOperation="lighter";c.fillStyle="#ffb13b";c.beginPath();c.ellipse(lx,ly-33+Math.sin(u*40),3.5,7,0,0,7);c.fill();c.restore()}
      if(b<1){const top=-42,bot=42,line=lerp(bot+4,top-4,b);
        paper(px,py,.08,1,{clip:()=>{c.moveTo(-40,-50);c.lineTo(40,-50);for(let i=8;i>=0;i--)c.lineTo(-40+i*10,line+Math.sin(i*2.1+u*9)*3);c.closePath()},char:b*.25});
        c.save();c.translate(px,py);c.rotate(.08);c.strokeStyle="#2a1d14";c.lineWidth=4;c.beginPath();for(let i=0;i<=8;i++)c.lineTo(-32+i*8,line+Math.sin(i*2.1+u*9)*3);c.stroke();c.restore();
        if(u>.5){for(let i=0;i<4;i++)add({t:"flame",x:px+rnd(-30,30),y:py+line+rnd(-4,4),vx:rnd(-15,15),vy:rnd(-140,-70),s:rnd(7,13),life:rnd(.35,.7)});
          if(random()<.4)add({t:"smoke",x:px+rnd(-20,20),y:py+line-30,vx:rnd(-10,10),vy:rnd(-50,-30),s:rnd(6,10),life:1.6});
          if(random()<.5)add({t:"ash",x:px+rnd(-30,30),y:py+line,vx:rnd(-20,20),vy:rnd(-30,10),g:120,life:1.4})}}
      else once("poof",()=>{for(let i=0;i<14;i++)add({t:"smoke",x:px+rnd(-15,15),y:py+rnd(-20,20),vx:rnd(-30,30),vy:rnd(-50,-10),s:rnd(8,14),life:1.5});for(let i=0;i<30;i++)add({t:"ash",x:px+rnd(-20,20),y:py,vx:rnd(-40,40),vy:rnd(-60,0),g:140,life:2})});
      pop(GX+60,G0.y-230,"¡A ARDER!",seg(u,1.2,2.8),"#ff8a3a",30);
    },
    shred(u){
      const sx=270,top=320;
      // papelera transparente detrás
      const fill=eo(seg(u,1.0,2.6));
      c.fillStyle="rgba(150,170,200,.12)";c.strokeStyle="#7d8aa0";c.lineWidth=2;rr(sx-34,top+22,68,GROUND-top-22,4);c.fill();c.stroke();
      c.fillStyle="#fbfbf7";for(let i=0;i<14;i++){const h=fill*rnd(18,30);c.fillRect(sx-30+i*4.4,GROUND-h,3,h)}
      const shake=u>.9&&u<2.5?Math.sin(u*90)*1.5:0;
      c.fillStyle=material("#38414f",sx-40,top-8,sx+40,top+22,true);c.strokeStyle=INK;c.lineWidth=2.5;rr(sx-40+shake,top-8,80,30,5);c.fill();c.stroke();c.fillStyle="#0d0f14";c.fillRect(sx-30+shake,top-9,60,4);
      c.fillStyle=u>.9&&u<2.5?"#ff5a5a":"#5be36b";c.beginPath();c.arc(sx+28+shake,top+8,3.5,0,7);c.fill();
      const move=eio(seg(u,0,.7)),down=seg(u,.9,2.3);
      const g=guy({...G0,aL:.3,aR:lerp(-.75,-2.1,move)*(down>0?lerp(1,.4,eo(seg(u,.9,1.2))):1),mood:down>0?"evil":"angry"});
      const px=lerp(GX+10,sx,move),py=lerp(G0.y-80,top-50,move)+down*90;
      if(down<1)paper(px+shake,py,0,1,{clip:()=>{c.rect(-40,-60,80,(top-10)-(py-60)+(-0))}});
      if(down>0&&down<1){for(let i=0;i<2;i++)add({t:"strip",x:sx+rnd(-28,28),y:top+26,vx:rnd(-5,5),vy:rnd(60,140),g:300,life:.45,rot:rnd(-.2,.2)})}
      pop(sx,top-70,"BRRRRR",seg(u,.9,2.6),"#7cff6b",28);
    },
    ball(u){
      const bx=295,btop=355;
      const cr=seg(u,0,.7),wind=seg(u,.8,1.05),thr=seg(u,1.05,1.9);
      const aR=thr>0?lerp(-2.8,-.6,eo(seg(u,1.05,1.3))):lerp(-.75,-2.8,eio(wind)),aL=cr<1?lerp(.75,.5,cr):.2;
      const g=guy({...G0,aL,aR,mood:thr>0?"evil":"angry",tilt:wind>0&&thr<.3?-.06:0});
      // papelera
      const wob=u>1.9?Math.sin((u-1.9)*25)*Math.exp(-(u-1.9)*4)*.12:0;
      c.save();c.translate(bx,GROUND);c.rotate(wob);c.fillStyle=material("#5c6b80",-24,-(GROUND-btop),24,0,true);c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.moveTo(-24,-(GROUND-btop));c.lineTo(24,-(GROUND-btop));c.lineTo(18,0);c.lineTo(-18,0);c.closePath();c.fill();c.stroke();
      c.strokeStyle="#7f8ea3";c.lineWidth=2;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*10,-(GROUND-btop)+8);c.lineTo(i*8,-8);c.stroke()}c.restore();
      if(cr<1&&thr===0){const p0=held(g);if(cr<.55)paper(p0[0],p0[1],Math.sin(u*30)*.1,lerp(1,.45,cr/.55),{sy:lerp(1,.7,cr/.55)});else ball(p0[0],p0[1],lerp(20,14,seg(cr,.55,1)),u*3)}
      else if(thr===0){const [hx,hy]=g.hr;ball(hx,hy-6,14,u*3)}
      else if(thr<1){const sx0=g.hr[0],sy0=G0.y-180,x=lerp(sx0,bx,thr),y=lerp(sy0,btop-6,thr)-Math.sin(thr*Math.PI)*150;ball(x,y,14,u*10);if(random()<.6)add({t:"smoke",x,y,s:3,life:.4,c:"#cfd6e0"})}
      if(u>1.9)once("swish",()=>burst(bx,btop,24,{min:80,max:240,p:{t:"spark",g:200}}));
      pop(bx-40,btop-70,"¡CANASTA!",seg(u,1.9,2.9),"#ffd23f",30);pop(bx+10,btop-30,"+3",seg(u,2.0,2.9),"#7cff6b",24);
    },
    plane(u){
      const fold=seg(u,0,.8),fl=seg(u,.95,2.6);
      const g=guy({...G0,aL:.75,aR:fl>0?lerp(-2.6,-1.4,eo(seg(u,.95,1.2))):lerp(-.75,-2.6,seg(u,.7,.95)),mood:fl>0?"happy":"angry"});
      const drawPlane=(x,y,a,s)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle="#fbfbf7";c.strokeStyle="#7d8aa0";c.lineWidth=1.5;c.beginPath();c.moveTo(26,0);c.lineTo(-22,-14);c.lineTo(-14,0);c.lineTo(-22,12);c.closePath();c.fill();c.stroke();c.fillStyle="#e3e7ee";c.beginPath();c.moveTo(26,0);c.lineTo(-14,0);c.lineTo(-18,6);c.closePath();c.fill();c.stroke();c.fillStyle="#d83b3b";c.font="800 6px system-ui";c.fillText("EXAMEN",-12,-3);c.restore()};
      const path=(v)=>{const x0=GX+30,y0=G0.y-110;if(v<.45){const w=v/.45;return [lerp(x0,265,w),y0-Math.sin(w*Math.PI)*40-w*30]}
        const w=(v-.45)/.55,a=w*Math.PI*2;return [265-Math.sin(a)*60+w*-120,y0-30-(1-Math.cos(a))*90+w*-60]};
      if(fl===0){const p0=held(g);if(fold<.6)paper(p0[0],p0[1],0,1,{sy:lerp(1,.3,fold/.6)});else drawPlane(p0[0],p0[1],-.2,lerp(.4,1,seg(fold,.6,1)))}
      else if(fl<1){const [x,y]=path(fl),[x2,y2]=path(Math.min(1,fl+.01));drawPlane(x,y,Math.atan2(y2-y,x2-x),1);if(random()<.8)add({t:"smoke",x,y,s:2.5,life:.6,c:"#cfd6e0"})}
      if(fl>=1)once("boom",()=>{const [x,y]=path(1);burst(x,y,50,{min:60,max:280,p:{t:"spark",g:120}});burst(x,y,24,{min:40,max:180,p:{t:"bit",g:300,drag:1.6,s:7,life:1.8}})});
      if(fl>=1){const [x,y]=path(1);pop(x,y-20,"¡BUM!",seg(u,2.6,3.3),"#ff5ea8",36)}
    },
    karate(u){
      const toss=seg(u,0,.55),crouch=seg(u,.45,.65),jump=seg(u,.65,1.5),hit=u>=1.0;
      const jy=jump>0?-Math.sin(jump*Math.PI)*70:crouch*8,kick=eio(seg(u,.75,1.0))*(1-seg(u,1.3,1.6));
      const g=guy({x:GX+eo(jump)*20,y:G0.y+jy,aL:lerp(.4,-2.2,kick),aR:lerp(-.4,-.9,kick),lL:lerp(0,.2,kick),lR:lerp(0,-2.0,kick)*-1,mood:"angry",tilt:-kick*.35,sq:1-crouch*.1+jump*0});
      const px=GX+70,pyTop=G0.y-210,py=lerp(G0.y-80,pyTop,eo(toss))+(u>.55?ei(seg(u,.55,1.2))*25:0);
      if(!hit)paper(lerp(GX,px,toss),py,u*4,1);
      else{const f=seg(u,1.0,1.8);if(f<1){paper(px-eo(f)*70,py-eo(f)*50+ei(f)*120,-f*4,1,{clip:diagClip(-1)});paper(px+eo(f)*80,py+eo(f)*20+ei(f)*120,f*5,1,{clip:diagClip(1)})}
        once("hit",()=>{paperBits(px,py,22,260);burst(px,py,20,{min:120,max:300,p:{t:"spark",c:"#ffd23f"}})});
        const sf=seg(u,1.0,1.4);if(sf<1){c.save();c.globalAlpha=1-sf;star(px,py,lerp(20,55,eo(sf)),8,"#ffd23f");c.restore()}}
      pop(GX+70,G0.y-280,"¡HIYAAA!",seg(u,.95,2.2),"#ffd23f",34);
    },
    rocket(u){
      const rx=272,stand=GROUND,lift=seg(u,1.4,3.2),ry=stand-ei(lift)*620+(u>1.0&&u<1.4?Math.sin(u*80)*1.5:0);
      const g=guy({...G0,aL:.3,aR:u<1.4?lerp(-.75,-1.7,eo(seg(u,.2,.6))):-2.7,mood:u>1.4?"happy":"evil",hTilt:u>1.4?-.15:0});
      c.save();c.translate(rx,ry);
      if(u>1.0){for(let i=0;i<3;i++)add({t:"flame",x:rx+rnd(-6,6),y:ry+2,vx:rnd(-20,20),vy:rnd(120,220),s:rnd(8,13),life:rnd(.25,.45)});if(random()<.7)add({t:"smoke",x:rx+rnd(-20,20),y:Math.min(ry+20,GROUND-6),vx:rnd(-60,60),vy:rnd(-20,10),s:rnd(8,14),life:1.6})}
      c.fillStyle="#d83b3b";c.strokeStyle=INK;c.lineWidth=2.5;c.beginPath();c.moveTo(-16,-20);c.lineTo(-30,0);c.lineTo(-16,-4);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(16,-20);c.lineTo(30,0);c.lineTo(16,-4);c.closePath();c.fill();c.stroke();
      c.fillStyle=material("#e9edf3",-16,0,16,0,true);rr(-16,-120,32,118,8);c.fill();c.stroke();c.fillStyle="#d83b3b";c.beginPath();c.moveTo(-16,-112);c.quadraticCurveTo(0,-160,16,-112);c.closePath();c.fill();c.stroke();
      c.restore();
      paper(rx,ry-62,0,.62);c.strokeStyle="#c9a86a";c.lineWidth=5;c.globalAlpha=.85;c.beginPath();c.moveTo(rx-20,ry-78);c.lineTo(rx+20,ry-78);c.moveTo(rx-20,ry-46);c.lineTo(rx+20,ry-46);c.stroke();c.globalAlpha=1;
      if(u<1.4){const n=3-Math.floor(seg(u,.2,1.4)*3);if(u>.2)pop(rx,G0.y-250,String(Math.max(1,n)),((u-.2)%.4)/.4,"#fff",44)}
      if(u>2.75)once("twinkle",()=>burst(rx,30,20,{min:40,max:160,p:{t:"spark",c:"#fff"}}));
      pop(W/2,90,"¡ADIÓS! 👋",seg(u,2.7,3.6),"#7cff6b",32);
    },
    laser(u){
      const sh=eo(seg(u,0,.45)),toss=eo(seg(u,.3,.8)),beam=u>.9&&u<2.0,boom=u>=2.0;
      const g=guy({...G0,aL:u<.45?lerp(.2,-2.6,sh):.2,aR:lerp(-.75,-1.6,toss)*(u<.8?1:lerp(1,.2,seg(u,.8,1))),mood:"angry",shades:u>.45});
      if(u<.45){const [hx,hy]=g.hl;c.fillStyle="#0d0f14";rr(hx-14,hy-8,12,8,3);c.fill();rr(hx+2,hy-8,12,8,3);c.fill()}
      const px=lerp(GX+10,262,toss),py=lerp(G0.y-80,G0.y-185,toss)+Math.sin(u*3)*6;
      if(!boom){const jit=beam?rnd(-2,2):0;paper(px+jit,py+jit,Math.sin(u*2)*.1,1,{char:beam?seg(u,.9,2)*.3:0})}
      if(beam){const [hx,hy]=g.head;c.save();c.globalCompositeOperation="lighter";for(const ex of [-8,8]){c.strokeStyle="rgba(255,40,60,.9)";c.lineWidth=4+Math.sin(u*60)*1.5;c.beginPath();c.moveTo(hx+ex,hy-1);c.lineTo(px+rnd(-6,6),py+rnd(-6,6));c.stroke();c.strokeStyle="#fff";c.lineWidth=1.3;c.stroke()}c.restore();
        for(let i=0;i<2;i++)add({t:"spark",x:px+rnd(-8,8),y:py+rnd(-8,8),vx:rnd(-200,200),vy:rnd(-200,100),g:300,c:pick(["#ffd23f","#ff5a5a","#fff"]),life:.4})}
      if(boom)once("pix",()=>{for(let i=0;i<8;i++)for(let j=0;j<10;j++){const x=px-28+i*8,y=py-36+j*8,an=Math.atan2(y-py,x-px),v=rnd(80,260);add({t:"pix",x,y,vx:Math.cos(an)*v,vy:Math.sin(an)*v,g:260,s:7,c:pick(["#fbfbf7","#fbfbf7","#d83b3b","#c6ccd6",ACC]),rot:rnd(0,3),vr:rnd(-6,6),life:rnd(.9,1.6)})}});
      pop(px,py-70,"ZZZAP",seg(u,1.0,2.0),"#ff5a5a",30);pop(px,py-60,"¡PUF!",seg(u,2.0,2.9),"#ffd23f",34);
    },
    dino(u){
      const run=seg(u,.5,1.4),dx=lerp(W+90,250,eo(run)),chomp=seg(u,1.5,2.2),leave=seg(u,2.5,3.3);
      const g=guy({...G0,aL:.75,aR:u>1.3?-.3:-.75,mood:u<1.3?"angry":u<2.3?"shock":"happy",hTilt:u>2.3?-.12:0,fx:1});
      const p0=held(g);
      // el examen sale volando hacia el dinosaurio
      const throwP=seg(u,1.3,1.65);
      if(throwP===0)paper(p0[0],p0[1],0,1);
      else if(throwP<1)paper(lerp(p0[0],dx-50,throwP),lerp(p0[1],G0.y-120,throwP)-Math.sin(throwP*Math.PI)*60,throwP*6,lerp(1,.8,throwP));
      const x=dx+eo(leave)*260,bob=Math.abs(Math.sin(u*14))*(run<1||leave>0?5:0),jaw=chomp>0&&chomp<1?Math.abs(Math.sin(chomp*Math.PI*4))*.5:(throwP>.5&&chomp===0?.5:0);
      c.save();c.translate(x,GROUND-bob);c.scale(-1,1);c.strokeStyle=INK;c.lineWidth=2.6;c.fillStyle=material("#5fbf5a",-55,-120,55,0);
      // cola y cuerpo
      c.beginPath();c.moveTo(20,-60);c.quadraticCurveTo(70,-70,95,-40);c.quadraticCurveTo(60,-50,25,-35);c.closePath();c.fill();c.stroke();
      c.beginPath();c.ellipse(5,-55,34,26,-.25,0,7);c.fill();c.stroke();
      const st=run<1||leave>0?Math.sin(u*14)*.5:0;[[-5,st],[15,-st]].forEach(([lx,a])=>{c.save();c.translate(lx,-38);c.rotate(a);c.fillStyle="#4ea84a";rr(-6,0,13,36,5);c.fill();c.stroke();c.restore()});
      c.beginPath();c.ellipse(-25,-90,16,22,.5,0,7);c.fill();c.stroke();
      c.save();c.translate(-38,-108);c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(-40,-22,-48,-6);c.lineTo(-10,2);c.closePath();c.fill();c.stroke();
      c.fillStyle="#fff";c.beginPath();c.arc(-10,-12,5,0,7);c.fill();c.stroke();c.fillStyle=INK;c.beginPath();c.arc(-11,-12,2.2,0,7);c.fill();
      c.rotate(jaw);c.fillStyle="#5fbf5a";c.beginPath();c.moveTo(-6,2);c.lineTo(-44,0);c.quadraticCurveTo(-36,14,-6,12);c.closePath();c.fill();c.stroke();
      c.fillStyle="#fff";for(let i=0;i<4;i++){c.beginPath();c.moveTo(-14-i*8,2);c.lineTo(-18-i*8,-4);c.lineTo(-22-i*8,2);c.fill()}c.restore();
      c.fillStyle="#4ea84a";c.beginPath();c.ellipse(-30,-62,4,10,.6,0,7);c.fill();c.stroke();
      c.restore();
      if(chomp>0&&chomp<1&&random()<.6)paperBits(dx-50,G0.y-120,1,120);
      pop(dx-30,G0.y-200,"ÑAM ÑAM",seg(u,1.5,2.4),"#7cff6b",30);pop(dx-40,G0.y-200,"¡BURP!",seg(u,2.35,3.2),"#ffd23f",30);
    },
    anvil(u){
      const put=seg(u,0,.5),fall=seg(u,.9,1.45),hit=u>=1.45,ax=262;
      const g=guy({...G0,aL:.3,aR:u<.5?lerp(-.75,-1.4,put):lerp(-1.4,-2.8,seg(u,.6,.9)),mood:hit?"evil":"angry",hTilt:-.1});
      // examen en el suelo
      if(u<.5){const p0=held(g);paper(lerp(p0[0],ax,eo(put)),lerp(p0[1],GROUND-5,eo(put)),0,1,{sy:lerp(1,.15,put)})}
      else if(!hit)paper(ax,GROUND-5,0,1,{sy:.15});
      // sombra que crece
      if(u>.6&&!hit){c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.ellipse(ax,GROUND,10+40*seg(u,.6,1.45),5,0,0,7);c.fill()}
      const ay=hit?GROUND-26:lerp(-260,GROUND-26,ei(fall)),sq=hit?1-Math.max(0,.15-(u-1.45))*1.2:1;
      if(u>.9){c.save();c.translate(ax,ay+26);c.scale(1/sq,sq);c.translate(0,-26);c.fillStyle=material("#4b5361",-40,-24,40,26,true);c.strokeStyle=INK;c.lineWidth=2.6;c.beginPath();c.moveTo(-40,-24);c.lineTo(40,-24);c.quadraticCurveTo(52,-20,58,-8);c.lineTo(22,-8);c.lineTo(18,10);c.lineTo(30,26);c.lineTo(-30,26);c.lineTo(-18,10);c.lineTo(-22,-8);c.lineTo(-40,-8);c.closePath();c.fill();c.stroke();
        c.fillStyle="#fff";c.font="900 11px system-ui";c.textAlign="center";c.fillText("1000 kg",4,-12);c.restore()}
      if(hit){once("crash",()=>{paperBits(ax,GROUND-10,30,280);for(let i=0;i<16;i++)add({t:"smoke",x:ax+rnd(-50,50),y:GROUND-6,vx:rnd(-120,120),vy:rnd(-40,-5),s:rnd(7,12),life:1.4,c:"#a59a86"})});
        c.fillStyle="#fbfbf7";c.strokeStyle="#9aa3b2";c.fillRect(ax-48,GROUND-4,10,4);c.fillRect(ax+36,GROUND-4,12,4)}
      pop(ax,GROUND-130,"¡CLONK!",seg(u,1.45,2.6),"#ffd23f",36);
    }
  };

  // ---------- celebración ----------
  function happy(h){
    let o={...G0,mood:"happy",shades:mode==="laser"};
    if(dance==="jump"){const j=Math.abs(Math.sin(h*Math.PI*2.3));o.y-=j*48;o.aL=Math.PI-.45+Math.sin(h*14)*.25;o.aR=-(Math.PI-.45)+Math.sin(h*14)*.25;o.lL=j*.35;o.lR=-j*.35;o.sq=1-(1-j)*.05}
    else if(dance==="spin"){o.fx=Math.cos(h*9);o.y-=Math.abs(Math.sin(h*9))*14;o.aL=2.4;o.aR=-2.4;o.lL=.2;o.lR=-.2;if(Math.abs(o.fx)<.15)o.fx=.15*Math.sign(o.fx||1)}
    else{o.aL=Math.PI-.4+Math.sin(h*12)*.6;o.aR=-1.2+Math.sin(h*12+1)*.4;o.tilt=Math.sin(h*6)*.12;o.lL=Math.max(0,Math.sin(h*6))*.6;o.y-=Math.abs(Math.sin(h*6))*10}
    o.x=GX+lerp(0,W/2-GX,eio(seg(h,0,.6)));
    guy(o);
    if(h<2.2&&random()<.9){for(let i=0;i<2;i++)add({t:"conf",x:rnd(0,W),y:-10,vx:rnd(-30,30),vy:rnd(60,140),g:60,drag:.6,rot:rnd(0,6),vr:rnd(-6,6),s:rnd(0,6),c:pick(COLORS),life:rnd(2.5,3.5)})}
    if(random()<.06)add({t:"heart",x:o.x+rnd(-50,50),y:o.y-150,vx:rnd(-20,20),vy:-60,s:rnd(14,22),e:pick(["⭐","💖","✨","🦷","🎉"]),life:1.4});
  }
  function headline(h){
    const a=seg(h,.15,.6);c.save();c.translate(W/2,118);const sc=back(a);c.scale(sc,sc);c.rotate(Math.sin(h*4)*.04);c.globalAlpha=clamp(a*3);
    cachedText(title,0,0,`900 ${title.length>12?34:42}px system-ui,sans-serif`,"#ffb627",INK,9,true);c.restore();
    if(sub){c.save();c.globalAlpha=clamp(seg(h,.5,1));c.font="700 16px system-ui,sans-serif";c.textAlign="center";c.fillStyle="#e8eef8";wrap(sub,W/2,156,W-40,21);c.restore()}
    if(h>.7)quoteFx(h-.7);
  }
  // Frase palabra a palabra: cada palabra entra con un salto, la clave en color, y luego el autor.
  let QL=null,quoteFont=null,quoteLH=0,quoteY=0;
  function quoteFx(q){
    c.save();c.textAlign="left";c.textBaseline="alphabetic";const maxW=W-34;
    if(!QL){
      // Fit every complete quote + author inside the canvas, including mobile.
      const words=("«"+quote[0]+"»").split(" ");let lines;
      for(let size=18;size>=13;size--){
        quoteFont=`italic 800 ${size}px Georgia,'Times New Roman',serif`;c.font=quoteFont;const sp=c.measureText(" ").width;lines=[[]];let w=0;
        words.forEach(wd=>{const ww=c.measureText(wd).width;if(w&&w+sp+ww>maxW){lines.push([]);w=0}const x=w?w+sp:0;lines[lines.length-1].push({wd,ww,x});w=x+ww});
        quoteLH=size+3;if(lines.length*quoteLH<=76||size===13)break
      }
      let longest=null;lines.flat().forEach(o=>{const bare=o.wd.replace(/[«»,.;:]/g,"");if(!longest||bare.length>longest.wd.replace(/[«»,.;:]/g,"").length)longest=o});longest.key=1;
      QL=lines.map(l=>{const tw=l.length?l[l.length-1].x+l[l.length-1].ww:0;return l.map(o=>({...o,x:o.x+(W-tw)/2}))});
      quoteY=Math.min(GROUND+30,H-14-QL.length*quoteLH-2)
    }
    const F=quoteFont,lh=quoteLH;
    let n=0;const y0=quoteY;
    QL.forEach((l,li)=>l.forEach(o=>{const u=seg(q,n*.07,n*.07+.35);n++;if(u<=0)return;const sc=back(u),y=y0+li*lh;
      c.save();c.translate(o.x+o.ww/2,y-6);c.scale(sc,sc);c.rotate((1-eo(u))*(n%2?.25:-.25));c.globalAlpha=clamp(u*2);
      cachedText(o.wd,0,6,F,o.key?(Math.sin(t*6)>0?"#ffd23f":"#ffe57a"):"#f4f1e6","rgba(6,9,14,.85)",4);c.restore()}));
    const ua=seg(q,n*.07+.2,n*.07+.6);if(ua>0){c.globalAlpha=ua;c.font="800 13px system-ui,sans-serif";c.textAlign="center";c.fillStyle=ACC;c.fillText("— "+quote[1],W/2+(1-eo(ua))*40,y0+QL.length*lh+2)}
    c.restore()}
  function wrap(txt,x,y,maxW,lh){const words=txt.split(" ");let line="",yy=y;for(const w of words){const tst=line?line+" "+w:w;if(c.measureText(tst).width>maxW&&line){c.fillText(line,x,yy);line=w;yy+=lh}else line=tst}if(line)c.fillText(line,x,yy);return Math.round((yy-y)/lh)+1}

  const initializedSnow=[false,false];
  function drawSnow(front){
    if(!forestReady||LEVEL<8)return;
    const key=front?1:0,el=snowLayers[key],{size,url}=snowPattern(front);
    if(!initializedSnow[key]){
      el.style.left=el.style.top=-size+"px";el.style.width=el.style.height=`calc(100% + ${size}px)`;
      el.style.backgroundImage=url;el.style.backgroundSize=size+"px "+size+"px";el.style.opacity="1";el.style.willChange="transform";initializedSnow[key]=true;
    }
    const dx=((t*(front?28:12)+Math.sin(t*.8)*(front?7:4))%size+size)%size,dy=(t*(front?40:23))%size;
    el.style.transform=`translate3d(${dx}px,${dy}px,0)`;
  }
  function scene(){
    if(!forestReady){
    // fondo y suelo
    const bg=c.createRadialGradient(W/2,GROUND-120,20,W/2,GROUND-120,420);bg.addColorStop(0,LEVEL>=9?"rgba(53,78,91,.98)":"rgba(40,52,72,.95)");bg.addColorStop(1,"rgba(10,13,20,0)");c.fillStyle=bg;c.fillRect(-W,-H,W*3,H*3);
    c.strokeStyle=ACC;c.globalAlpha=.55;c.lineWidth=2;c.beginPath();c.moveTo(-W,GROUND+1);c.lineTo(W*2,GROUND+1);c.stroke();c.globalAlpha=.12;c.fillStyle=ACC;c.fillRect(-W,GROUND+2,W*3,H);c.globalAlpha=1;
    if(LEVEL>=1){
      // A grounded studio stage, not weather or fog obscuring the character.
      c.save();
      const depth=c.createLinearGradient(0,GROUND,0,GROUND+H);
      depth.addColorStop(0,LEVEL>=7?"rgba(43,75,84,.42)":"rgba(32,59,68,.28)");
      depth.addColorStop(1,"rgba(4,17,22,.75)");
      c.fillStyle=depth;c.fillRect(-W,GROUND+2,W*3,H);
      if(LEVEL>=5){const sheen=c.createRadialGradient(W/2,GROUND+8,1,W/2,GROUND+8,110);sheen.addColorStop(0,"rgba(161,226,223,.15)");sheen.addColorStop(1,"rgba(161,226,223,0)");c.fillStyle=sheen;c.fillRect(-W,GROUND+2,W*3,80)}
      if(LEVEL>=3){const key=c.createRadialGradient(W*.24,GROUND-155,3,W*.24,GROUND-155,260);key.addColorStop(0,"rgba(244,215,164,.13)");key.addColorStop(1,"rgba(244,215,164,0)");c.fillStyle=key;c.fillRect(-W,-H,W*3,H*2)}
      if(LEVEL>=4){const x=t<T1?GX:W/2;c.save();c.translate(x,GROUND+3);c.scale(1,.22);const sh=c.createRadialGradient(0,0,4,0,0,50);sh.addColorStop(0,"rgba(0,0,0,.52)");sh.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=sh;c.fillRect(-50,-50,100,100);c.restore()}
      c.restore();
    }
    c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(t<T1?GX:W/2,GROUND+3,32,6,0,0,7);c.fill();
    }else{
      // The icy road itself supplies realistic ground and reflections.
      // Keep a soft contact shadow only; no glowing synthetic floor grid.
      const x=t<T1?GX:W/2;c.save();c.translate(x,GROUND+3);c.scale(1,.24);const sh=c.createRadialGradient(0,0,3,0,0,48);sh.addColorStop(0,"rgba(4,10,14,.60)");sh.addColorStop(1,"rgba(4,10,14,0)");c.fillStyle=sh;c.fillRect(-48,-48,96,96);c.restore();
      drawSnow(false)
    }
    // modo
    c.save();c.globalAlpha=clamp(t*3)*(t<T1?1:1-seg(t,T1,T1+.4));c.font="700 13px system-ui,sans-serif";c.textAlign="center";c.fillStyle="#9aa6b8";c.fillText(M.e+"  "+M.n.toUpperCase(),W/2,40);c.restore();
    if(t<T0){const g=guy(holdPose(t));const p=held(g);paper(p[0],p[1],Math.sin(t*50)*.03,1);bubble(GX+60,G0.y-170,taunt,clamp(t*5))}
    else if(t<T1){const u=t-T0;D[mode](u);bubble(GX+60,G0.y-170,taunt,1-clamp(u*4))}
    else happy(t-T1);
  }
  // Fixed simulation clock: 60 steps per second, independent of display FPS.
  // Mode selection stays random; each mode's particles use a reproducible seed.
  let accumulator=0,ticks=0;const STEP=1/60;
  function paint(dt){
    c.setTransform(1,0,0,1,0,0);const d=cv.width/cw;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,cw,ch);
    c.save();c.translate(ox,oy);c.scale(k,k);stepP(dt);
    scene();drawP();drawSnow(true);if(t>=T1)headline(t-T1);c.restore();
    ov.dataset.motionTick=String(ticks);
    if(t>1.2)hint.style.opacity="1";
  }
  function simulateOnly(){
    stepP(STEP);
    c=sim;
    try{if(t>=T1)happy(t-T1);else if(t>=T0)D[mode](t-T0)}finally{c=raster}
  }
  function frame(ts){
    if(closed)return;
    if(canvasForest!==forestReady)size();
    if(last==null){last=ts;paint(0)}
    else{
      const elapsed=Math.max(0,ts-last);
      // A sustained overload, not a single GC pause, lowers raster resolution.
      // Animation simulation/timing and the sharp background remain independent.
      if(elapsed>38&&elapsed<500)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
      if(slowFrames>=9&&scaleBudget>.7){scaleBudget=Math.max(.7,scaleBudget*.8);slowFrames=0;size()}
      accumulator+=Math.min(.2,elapsed/1000);last=ts;
      while(accumulator+1e-8>=STEP&&!closed){accumulator-=STEP;ticks++;t=ticks*STEP*1.15;if(t>TEND+1.2){paint(STEP);/* Leave the complete final message visible for two real seconds, without additional frame rendering. */holdTimer=setTimeout(close,2000);return}if(accumulator+1e-8>=STEP)simulateOnly();else paint(STEP);}
    }
    requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
  return true;
};
window.examParty.modes=KEYS;
})();

