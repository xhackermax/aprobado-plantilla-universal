/* Grabaciones largas de lluvia CC0 .
   Dos reproductores precargados y fundido de ganancia sin detener el anterior
   hasta que el nuevo está reproduciéndose. */
(function(){
"use strict";
const AC=window.AudioContext||window.webkitAudioContext;
const BASE=new URL("media/",location.href).href;
const KEY="study-template-v1-rain",FADE=4;
// Audios existentes proporcionados por el usuario; se sirven directamente
// desde su almacenamiento, sin descargar música de otros servicios.
const TOKYO={desktop:BASE+"music-tokyo-rain-v1-4k.webp"};
const TOKYO_AUDIO_BASE=BASE;
const TRACKS=[{"id": "suave", "name": "Lluvia continua", "author": "Simon Spiers", "source": "https://freesound.org/people/Simon%20Spiers/sounds/482935/", "license": "CC0 1.0", "file": "rain-long-v2-suave.mp3", "duration": 1215.0, "lufs": -25.21, "peak": -2.67, "silence_events": 0}, {"id": "porche", "name": "Lluvia desde el porche", "author": "joedeshon", "source": "https://freesound.org/people/joedeshon/sounds/430765/", "license": "CC0 1.0", "file": "rain-long-v2-porche.mp3", "duration": 1215.0, "lufs": -24.02, "peak": -2.53, "silence_events": 0}, {"id": "tejado", "name": "Lluvia sobre el tejado", "author": "archerjosiah", "source": "https://freesound.org/people/archerjosiah/sounds/843483/", "license": "CC0 1.0", "file": "rain-long-v2-tejado.mp3", "duration": 1215.0, "lufs": -30.76, "peak": -0.49, "silence_events": 0}, {"id": "tormenta", "name": "Lluvia y truenos lejanos", "author": "jm", "source": "https://freesound.org/people/jm/sounds/495057/", "license": "CC0 1.0", "file": "rain-long-v2-tormenta.mp3", "duration": 1215.0, "lufs": -24.15, "peak": -2.04, "silence_events": 0}];
// Canciones añadidas en public/media/music/ (lista generada por build-offline.py en music-tracks.js).
for(const t of (Array.isArray(window.EXTRA_TRACKS)?window.EXTRA_TRACKS:[]))if(t&&t.url&&t.name)TRACKS.push(Object.assign({author:"Audio propio",duration:0},t));
const BUILTIN=TRACKS.length;
let cfg={t:0,v:.45,auto:true};
try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){}
cfg.t=Math.max(0,Math.min(TRACKS.length-1,cfg.t|0));cfg.v=Math.max(0,Math.min(1,+cfg.v||0));
const save=()=>{try{cfg.id=TRACKS[cfg.t]?.id;localStorage.setItem(KEY,JSON.stringify(cfg))}catch(_){}};
let decks=[],ctx=null,master=null,active=null,outgoing=null,pending=null,
  playing=false,ducked=false,busy=false,gen=0,fadeTimer=0,tickTimer=0,masterLevel=0;
/* Paisajes suministrados por el usuario: sorteo sin reemplazo, separado
   del orden de reproducción. Guardar solo la última foto evita que una
   nueva sesión arranque siempre igual o repita la anterior. */
const WALL_KEY=KEY+"-last-wall-v2",WALLS=[1,2,3,4,5].map(i=>({
  desktop:BASE+"music-winter-v2-"+i+"-4k.webp",
  phone:BASE+"music-winter-v3-"+i+"-phone.webp",
  "tablet-p":BASE+"music-winter-v3-"+i+"-tablet-p.webp",
  "tablet-l":BASE+"music-winter-v3-"+i+"-tablet-l.webp",
  portraitPreview:BASE+"music-winter-v3-"+i+"-portrait-preview.webp",
  fallback:BASE+"music-winter-v1-"+i+".webp"
})).concat(["torii","boardwalk","gorge"].map(name=>{
  const stem=BASE+"music-nature-v1-"+name+"-";
  return {desktop:stem+"4k.webp",phone:stem+"phone.webp",
    "tablet-p":stem+"tablet-p.webp","tablet-l":stem+"tablet-l.webp",
    portraitPreview:stem+"portrait-preview.webp",fallback:stem+"wide-preview.webp"};
}));
const TOKYO_WALL={desktop:TOKYO.desktop,phone:BASE+"music-tokyo-rain-v2-phone.webp",
  "tablet-p":BASE+"music-tokyo-rain-v2-tablet-p.webp","tablet-l":BASE+"music-tokyo-rain-v2-tablet-l.webp",
  portraitPreview:BASE+"music-tokyo-rain-v2-portrait-preview.webp",fallback:BASE+"music-tokyo-rain-v2-wide-preview.webp"};
let wallLast=null,wallBags={rain:[],tokyo:[]},wallGen=0,wallRoot=null,wallPreload=null,
    wallRequested=null,wallProfile=null,wallResizeTimer=0;
// Aspect ratio (not device name or pixel density) avoids treating a tall
// 1024px iPad as desktop and adapting when a tablet rotates or resizes.
function currentWallProfile(){
  const w=window.innerWidth,h=window.innerHeight,ratio=w/Math.max(1,h);
  if(ratio<.65)return "phone";
  if(ratio<=1)return "tablet-p";
  if(ratio<1.53)return "tablet-l";
  return w<=1100?"wide-compact":"desktop";
}
function wallSpec(id,profile=currentWallProfile()){
  const source=id==="tokyo"?TOKYO_WALL:WALLS[+id-1];
  const portrait=profile==="phone"||profile==="tablet-p";
  return {hd:source[profile]||source.desktop,preview:portrait?source.portraitPreview:source.fallback,profile};
}
// A single remembered last scene prevents repeats even when changing
// between natural rain and the Japan-themed music playlist. Old preferences
// use a zero-based numeric index; migrate them without resetting other settings.
try{
  const x=localStorage.getItem(WALL_KEY),old=localStorage.getItem(KEY+"-last-wall");
  if(x==="tokyo"||/^[1-8]$/.test(x||""))wallLast=x;
  else if(old!==null&&/^[0-4]$/.test(old))wallLast=String(+old+1);
}catch(_){}
function wallPool(track=cfg.t){
  return TRACKS[track].wall==="tokyo"?["tokyo","6","7","8"]:["tokyo",...WALLS.map((_,i)=>String(i+1))];
}
function wallGroup(track){return TRACKS[track].wall==="tokyo"?"tokyo":"rain"}
function refillWalls(track){
  const pool=wallPool(track);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  wallBags[wallGroup(track)]=pool;
  return pool;
}
function peekWallId(track){
  let bag=wallBags[wallGroup(track)];
  if(!bag.length||(bag.length===1&&bag[0]===wallLast))bag=refillWalls(track);
  if(bag[0]===wallLast){
    const j=1+Math.floor(Math.random()*(bag.length-1));[bag[0],bag[j]]=[bag[j],bag[0]];
  }
  return bag[0];
}
function takeWallId(track){
  const id=peekWallId(track);wallBags[wallGroup(track)].shift();return id;
}
function decodeWall(url){
  const image=new Image();image.decoding="async";image.src=url;
  const ready=image.decode?image.decode().then(()=>image,()=>null):new Promise(resolve=>{if(image.complete)resolve(image.naturalWidth?image:null);else{image.onload=()=>resolve(image);image.onerror=()=>resolve(null)}});
  return {image,ready};
}
function makeWallPreload(id,variant=currentWallProfile()){
  const spec=wallSpec(id,variant);
  const preview=decodeWall(spec.preview),hd=decodeWall(spec.hd);
  const first=(p)=>p.then(image=>image||Promise.reject(new Error("wall unavailable")));
  return {id,variant,hd,ready:Promise.any([first(hd.ready),first(preview.ready)]).catch(()=>null)};
}
function preloadWall(track=cfg.t){
  const id=peekWallId(track),variant=currentWallProfile();
  if(wallPreload?.id===id&&wallPreload.variant===variant)return wallPreload;
  return wallPreload=makeWallPreload(id,variant);
}
function wallModeActive(id,track){return playing&&cfg.t===track&&wallPool(track).includes(id)}
async function applyWall(pre,g,track,keepCurrent=false){
  const {id,variant}=pre;wallRequested=id;wallProfile=variant;
  const image=pre.hd.image.naturalWidth&&pre.hd.image.complete?pre.hd.image:await pre.ready;
  if(g!==wallGen||!wallModeActive(id,track))return false;
  if(!image)return false;
  // During rotation keep the currently visible composition until new HD is
  // decoded; use the preview only if nothing has yet been painted.
  if(!keepCurrent||!wallRoot?.querySelector(".wall-current")||image===pre.hd.image)renderWall(image,id,variant);
  wallLast=id;try{localStorage.setItem(WALL_KEY,id)}catch(_){}
  pre.hd.ready.then(hd=>{if(g===wallGen&&wallModeActive(id,track)){if(hd&&hd!==image)renderWall(hd,id,variant);else if(!hd&&keepCurrent&&document.body.dataset.musicWallpaperProfile!==variant)renderWall(image,id,variant)}});
  return true;
}
function nextWallTrack(track=cfg.t){return cfg.auto?(track+1)%TRACKS.length:track}
async function showWall(){
  const g=++wallGen,track=cfg.t;
  for(let tries=0;tries<wallPool(track).length;tries++){
    const pre=preloadWall(track);takeWallId(track);wallPreload=null;
    if(await applyWall(pre,g,track)){preloadWall(nextWallTrack(track));return}
    if(g!==wallGen||!wallModeActive(pre.id,track))return;
  }
}
function adaptWallpaper(){
  const variant=currentWallProfile(),id=wallRequested,track=cfg.t;
  if(!id||!wallModeActive(id,track)||variant===wallProfile)return;
  const spec=wallSpec(id,variant),current=wallRoot?.querySelector(".wall-current");
  wallPreload=null;
  if(current?.src===spec.hd&&current.naturalWidth){wallProfile=variant;document.body.dataset.musicWallpaperProfile=variant;preloadWall(nextWallTrack(track));return}
  const g=++wallGen;applyWall(makeWallPreload(id,variant),g,track,true).then(()=>{if(g===wallGen&&wallModeActive(id,track))preloadWall(nextWallTrack(track))});
}
window.addEventListener("resize",()=>{clearTimeout(wallResizeTimer);wallResizeTimer=setTimeout(adaptWallpaper,160)},{passive:true});
function renderWall(image,id,variant){
  if(!wallRoot){wallRoot=document.createElement("div");wallRoot.id="rain-wallpapers";wallRoot.setAttribute("aria-hidden","true");document.body.prepend(wallRoot)}
  const previous=wallRoot.querySelector(".wall-current");
  // Keep the previous image opaque until the new decoded one has faded in.
  const next=image;next.className="wall-image wall-current";
  if(previous){previous.classList.remove("wall-current");previous.classList.add("wall-out");}
  // At most two decoded image elements; rapid skipping cannot stack layers.
  for(const img of wallRoot.querySelectorAll(".wall-out"))if(img!==previous)img.remove();
  wallRoot.appendChild(next);
  // Establish the initial opacity once before the compositor fade.
  void next.offsetWidth;
  wallRoot.classList.add("active");document.body.dataset.musicWallpaper=id;document.body.dataset.musicWallpaperProfile=variant;
  requestAnimationFrame(()=>{if(next.isConnected)next.classList.add("shown")});
  setTimeout(()=>{if(previous?.classList.contains("wall-out"))previous.remove()},1250);
}
function hideWall(){
  ++wallGen;wallRequested=null;wallProfile=null;delete document.body.dataset.musicWallpaper;delete document.body.dataset.musicWallpaperProfile;
  wallRoot?.classList.remove("active");
  const old=wallRoot,g=wallGen;setTimeout(()=>{if(old&&g===wallGen){old.remove();wallRoot=null}},1250);
}
const vol=()=>Math.pow(cfg.v,1.35)*(ducked?.25:1);
const standby=()=>decks.find(d=>d!==active)||null;
const hold=(param,now)=>{if(typeof param.cancelAndHoldAtTime==="function")param.cancelAndHoldAtTime(now);else param.cancelScheduledValues(now)};
const ramp=(param,v,sec)=>{const now=ctx.currentTime,from=param.value;hold(param,now);param.setValueAtTime(from,now);param.linearRampToValueAtTime(v,now+Math.max(.01,sec))};
function applyFallback(d){if(!master&&d)d.audio.volume=Math.max(0,Math.min(1,masterLevel*d.level))}
function masterGain(v,sec=.25){masterLevel=v;if(master)ramp(master.gain,v,sec);else for(const d of decks)applyFallback(d)}
function level(d,v,sec=.25){if(!d)return;d.level=v;if(d.node)ramp(d.node.gain,v,sec);else applyFallback(d)}
function ensure(){
  if(decks.length)return;
  try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(_){}
  if(AC){try{ctx=new AC();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)}catch(_){ctx=null;master=null}}
  for(let i=0;i<2;i++){
    const audio=new Audio();audio.preload="auto";audio.crossOrigin="anonymous";audio.loop=true;
    const d={audio,index:-1,node:null,level:0};
    if(master){d.node=ctx.createGain();d.node.gain.value=0;ctx.createMediaElementSource(audio).connect(d.node);d.node.connect(master)}
    else audio.volume=0;
    audio.addEventListener("timeupdate",()=>{if(d===active&&playing)maybeAdvance()});
    audio.addEventListener("playing",()=>{if(d===active&&playing){busy=false;masterGain(vol(),.2);ui()}});
    audio.addEventListener("waiting",()=>{if(d===active&&playing){busy=true;ui()}});
    audio.addEventListener("error",()=>{if(d===active&&playing){hideWall();busy=false;status("No se pudo reproducir la grabación. Elige otra pista.")}});
    decks.push(d)
  }
}
function prepare(d,i){
  if(!d)return;
  if(d.index===i&&d.audio.src&&!d.audio.error)return;
  d.audio.pause();level(d,0,.01);d.index=i;d.audio.src=TRACKS[i].url?new URL(TRACKS[i].url,location.href).href:(TRACKS[i].wall==="tokyo"?TOKYO_AUDIO_BASE:BASE)+encodeURIComponent(TRACKS[i].file);d.audio.load()
}
function finishFade(){
  clearTimeout(fadeTimer);fadeTimer=0;
  if(outgoing){outgoing.audio.pause();level(outgoing,0,.01);outgoing=null}
}
function preloadNext(){
  if(!active||outgoing||pending||!playing)return;
  const upcoming=cfg.auto?(active.index+1)%TRACKS.length:active.index;
  prepare(standby(),upcoming)
}
function fail(m){playing=false;busy=false;++gen;hideWall();pending=null;clearInterval(tickTimer);finishFade();for(const d of decks)d.audio.pause();masterGain(0,.1);status(m)}
async function initial(i){
  ensure();if(ctx)ctx.resume().catch(()=>{});
  if(!active)active=decks[0];
  const g=++gen;prepare(active,i);playing=true;busy=true;cfg.t=i;save();status("");
  level(active,1,.04);masterGain(vol(),.35);showWall();
  try{await active.audio.play();if(g!==gen||!playing)return;busy=false;status("");preloadNext()}catch(e){if(g===gen&&playing&&e?.name!=="AbortError")fail("No se pudo reproducir. Revisa la conexión.")}
}
async function crossfade(i,automatic=false){
  if(!playing||!active)return;
  if(automatic&&(pending||outgoing))return;
  const target=standby();if(!target)return;
  if(automatic&&(target.index!==i||target.audio.readyState<2)){preloadNext();return}
  // A manual selection during a fade settles the existing transition first.
  finishFade();const g=++gen,old=active;pending={g,target,i};busy=true;status("");
  prepare(target,i);try{target.audio.currentTime=0}catch(_){}level(target,0,.01);
  if(ctx)ctx.resume().catch(()=>{});
  try{await target.audio.play()}catch(e){if(g===gen){target.audio.pause();pending=null;busy=false;status("La siguiente grabación no está disponible; continúa la actual.")}return}
  if(g!==gen||!playing){if(pending?.target!==target&&active!==target)target.audio.pause();return}
  // The promise resolves only after playback starts; keep the original audible
  // if the replacement is still buffering, rather than introduce a silent gap.
  pending=null;outgoing=old;active=target;cfg.t=i;save();busy=false;
  if(old.index!==i)showWall();
  const remaining=old.audio.duration-old.audio.currentTime;
  const seconds=automatic&&Number.isFinite(remaining)?Math.max(.15,Math.min(FADE,remaining-.12)):FADE;
  if(master){
    // Equal-power blend for two independent rain recordings: avoids the
    // audible centre-volume dip of a linear amplitude fade.
    const now=ctx.currentTime,oldStart=old.node.gain.value;
    hold(old.node.gain,now);hold(target.node.gain,now);
    old.node.gain.setValueAtTime(oldStart,now);target.node.gain.setValueAtTime(0,now);
    // Scheduled short ramps approximate an equal-power curve without the
    // overlapping AudioParam curves that can occur when skipping rapidly.
    for(let n=1;n<=24;n++){
      const f=n/24,angle=f*Math.PI/2,t=now+seconds*f;
      old.node.gain.linearRampToValueAtTime(oldStart*Math.cos(angle),t);
      target.node.gain.linearRampToValueAtTime(Math.sin(angle),t)
    }
    old.level=0;target.level=1
  }
  else{
    // Fallback for browsers without Web Audio; same recordings and no dead air.
    const ms=performance.now();const blend=now=>{if(g!==gen||!playing)return;let f=Math.min(1,(now-ms)/(seconds*1000));level(old,Math.cos(f*Math.PI/2));level(target,Math.sin(f*Math.PI/2));if(f<1)requestAnimationFrame(blend)};requestAnimationFrame(blend)
  }
  status("");fadeTimer=setTimeout(()=>{if(g===gen){finishFade();preloadNext();ui()}},seconds*1000+120)
}
function maybeAdvance(){
  if(!playing||!active||pending||outgoing)return;
  const a=active.audio,remaining=a.duration-a.currentTime;
  if(Number.isFinite(remaining)&&remaining>0&&remaining<=FADE+.4){
    const i=cfg.auto?(active.index+1)%TRACKS.length:active.index;
    crossfade(i,true)
  }
}
function play(){
  ensure();if(ctx)ctx.resume().catch(()=>{});
  if(playing)return;playing=true;clearInterval(tickTimer);
  initial(cfg.t);tickTimer=setInterval(maybeAdvance,200);ui()
}
function pause(){
  ++gen;playing=false;busy=false;hideWall();clearInterval(tickTimer);pending=null;finishFade();for(const d of decks)d.audio.pause();masterGain(0,.1);status("");ui()
}
function toggle(){playing?pause():play()}
function pick(i){i=(i+TRACKS.length)%TRACKS.length;if(playing){crossfade(i,false)}else{cfg.t=i;save();ui()}}
function go(d){pick((pending?.i??cfg.t)+d)}
function setVol(v){cfg.v=Math.max(0,Math.min(1,v));save();if(playing)masterGain(vol(),.15)}
function duck(on){on=!!on;if(on===ducked)return;ducked=on;if(playing)masterGain(vol(),.4);ui()}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&playing){if(ctx&&ctx.state!=="running")ctx.resume().catch(()=>{});maybeAdvance()}});
window.addEventListener("pagehide",()=>{if(playing)pause()});
/* ---------- interfaz ---------- */
const css=`
/* Two opacity-composited image layers; no per-frame JS, filter or blur. */
#rain-wallpapers{position:fixed;inset:0;z-index:-2;isolation:isolate;overflow:hidden;pointer-events:none;opacity:0;transition:opacity 1s ease;contain:strict;background:#09131d}
#rain-wallpapers.active{opacity:1}
#rain-wallpapers .wall-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center center;opacity:0;transition:opacity 1.15s ease;z-index:0}
#rain-wallpapers .wall-current{z-index:1}
#rain-wallpapers .wall-image.shown,#rain-wallpapers .wall-out{opacity:1}
#rain-wallpapers::after{content:"";position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(3,14,24,.34),rgba(4,17,26,.42) 48%,rgba(0,12,22,.58))}
body[data-music-wallpaper] .card{background:linear-gradient(135deg,rgba(12,37,48,.85),rgba(5,19,29,.83));border-color:rgba(198,239,248,.26);box-shadow:0 12px 32px rgba(0,12,25,.22),inset 0 1px 0 rgba(207,252,255,.14)}
:root:not([data-palette-mode=light]) body[data-music-wallpaper] .card{--ink:#f2fcff;--muted:#bad2d9;color:var(--ink)}
:root:not([data-palette-mode=light]) body[data-music-wallpaper] header.top,:root:not([data-palette-mode=light]) body[data-music-wallpaper] nav.tabs{background:rgba(4,16,25,.94);backdrop-filter:none;-webkit-backdrop-filter:none;--muted:#bad2d9}
:root[data-palette-mode=light] body[data-music-wallpaper] .card{background:rgba(249,252,253,.91);border-color:#a8c9d1}
:root[data-palette-mode=light] body[data-music-wallpaper] header.top,:root[data-palette-mode=light] body[data-music-wallpaper] nav.tabs{background:rgba(247,252,255,.96);backdrop-filter:none;-webkit-backdrop-filter:none}

@media(prefers-reduced-motion:reduce){#rain-wallpapers,#rain-wallpapers .wall-image{transition:none}}
#rainOpen{width:44px;height:44px;position:relative;touch-action:manipulation;user-select:none;-webkit-touch-callout:none}
#rainOpen.on{border-color:var(--accent);box-shadow:0 0 12px var(--glow)}
#rainOpen.on .rdrop{animation:rainDrop 1.1s linear infinite}#rainOpen.on .rdrop:nth-child(3){animation-delay:.37s}#rainOpen.on .rdrop:nth-child(4){animation-delay:.73s}
@keyframes rainDrop{0%{transform:translateY(-2px);opacity:0}30%{opacity:1}100%{transform:translateY(4px);opacity:0}}
.rain-pop{position:fixed;z-index:45;top:calc(64px + env(safe-area-inset-top));right:max(10px,calc((100vw - 1320px)/2 + 10px));width:min(340px,calc(100vw - 20px));background:var(--surface);border:1px solid var(--accent);border-radius:16px;padding:14px;box-shadow:0 12px 34px rgba(0,0,0,.55),0 0 18px var(--glow);display:flex;flex-direction:column;gap:10px}
.rain-pop[hidden]{display:none}.rain-pop{max-height:calc(100dvh - 82px);overflow-y:auto}.rain-pop>*{flex-shrink:0}.rain-list{max-height:min(42dvh,340px);min-height:min(120px,35dvh);overflow-y:auto;overscroll-behavior:contain}.rain-credit{font-size:.75rem;color:var(--muted)}.rain-credit summary{cursor:pointer}.rain-credit ul{padding-left:16px;margin:6px 0}.rain-credit a{color:var(--accent-text)}
.rain-pop h3{margin:0;font-size:1rem;color:var(--accent-text);display:flex;align-items:center;gap:8px}
.rain-pop h3 .x{margin-left:auto}
.rain-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.rain-list button{min-height:44px;box-sizing:border-box;width:100%;text-align:left;text-decoration:none;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer;font:inherit}
.rain-list button[aria-current="true"]{border-color:var(--accent);background:var(--accent-soft)}
.rain-list .n{font-weight:600;font-size:.92rem;min-width:0;flex:1}.rain-list .duration{font-size:.76rem;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;margin-left:auto}
.rain-list li{display:flex;gap:6px;align-items:stretch}.rain-list li>button[data-rt]{flex:1}.rain-list .rain-del{flex:none;width:40px;min-height:44px;border-radius:10px;border:1px solid var(--line,#444);background:transparent;color:var(--muted);font-size:1.1rem;cursor:pointer}
.rain-mine{display:flex;flex-direction:column;gap:4px}.rain-mine p{margin:0}
.rain-list .ix{width:20px;text-align:center;color:var(--accent-text);flex:none}
.rain-ctl{display:flex;align-items:center;justify-content:center;gap:14px}
.rain-ctl .play{width:58px;height:58px;border-radius:50%;padding:0;min-height:0}
.rain-vol{display:flex;align-items:center;gap:8px;font-size:.85rem}.rain-vol input{flex:1;accent-color:var(--accent)}
.rain-auto{display:flex;align-items:center;gap:8px;font-size:.85rem}.rain-auto input{width:18px;height:18px;accent-color:var(--accent)}

.rain-mini{position:fixed;z-index:25;top:calc(12px + env(safe-area-inset-top));right:12px;display:flex;align-items:center;gap:6px;padding:4px 4px 4px 10px;border-radius:999px;background:var(--surface);border:1px solid var(--accent);box-shadow:0 0 14px var(--glow);font-size:.8rem;color:var(--accent-text)}
.rain-mini[hidden]{display:none}.rain-mini button{width:34px;height:34px;border-radius:50%}
`;
const IC={
  rain:'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M7 14.5a4.5 4.5 0 1 1 1.3-8.8A5.5 5.5 0 0 1 18.6 8 3.3 3.3 0 0 1 18 14.5H7Z"/><path class="rdrop" d="M8.5 17.5l-.8 2"/><path class="rdrop" d="M12.5 17.5l-.8 2"/><path class="rdrop" d="M16.5 17.5l-.8 2"/></svg>',
  play:'<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  prev:'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 6h2v12H7zM20 6v12l-9-6z"/></svg>',
  next:'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M15 6h2v12h-2zM4 6v12l9-6z"/></svg>'
};
let btn,pop,mini,statusMsg="";
const fmtDur=t=>t.duration>0?Math.floor(t.duration/60)+":"+String(Math.floor(t.duration%60)).padStart(2,"0"):"";
const escH=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function listHTML(){return TRACKS.map((t,i)=>`<li><button type="button" data-rt="${i}"><span class="ix">${i+1}</span><span class="n">${escH(t.name)}</span><span class="duration">${fmtDur(t)}</span></button>${t.mine?`<button type="button" class="rain-del" data-rdel="${escH(t.id)}" aria-label="Quitar ${escH(t.name)} de este dispositivo" title="Quitar">×</button>`:""}</li>`).join("")}
function creditHTML(){return TRACKS.map(t=>t.source&&/^https:\/\//.test(t.source)?`<li><a href="${escH(t.source)}" target="_blank" rel="noopener noreferrer">${escH(t.name)} · ${escH(t.author)} · ${escH(t.license)}</a></li>`:`<li>${escH(t.name)} · ${escH(t.author)}${t.license?" · "+escH(t.license):""}</li>`).join("")}
function rerenderList(){if(!pop)return;pop.querySelector(".rain-list").innerHTML=listHTML();pop.querySelector(".rain-credit ul").innerHTML=creditHTML();ui()}
/* Canciones importadas desde el dispositivo: IndexedDB (Blob), sin servidor, también sin conexión. */
const MINE_DB="study-template-music",MINE_STORE="songs";
function mineDB(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error("sin IndexedDB"));const r=indexedDB.open(MINE_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(MINE_STORE,{keyPath:"id"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function mineTx(mode,fn){return mineDB().then(db=>new Promise((res,rej)=>{const tx=db.transaction(MINE_STORE,mode),st=tx.objectStore(MINE_STORE);const out=fn(st);tx.oncomplete=()=>{db.close();res(out&&"result" in out?out.result:undefined)};tx.onerror=tx.onabort=()=>{db.close();rej(tx.error)}}))}
function mineTrack(rec){return {id:rec.id,name:rec.name,author:"Canción propia",license:"",duration:rec.duration||0,url:URL.createObjectURL(rec.blob),mine:true}}
function mediaDuration(blob){return new Promise(res=>{const a=new Audio(),u=URL.createObjectURL(blob);const done=d=>{URL.revokeObjectURL(u);res(Number.isFinite(d)?d:0)};a.preload="metadata";a.onloadedmetadata=()=>done(a.duration);a.onerror=()=>done(0);setTimeout(()=>done(0),8000);a.src=u})}
function mineMsg(m){const el=pop&&pop.querySelector(".rain-mine-st");if(el)el.textContent=m}
async function loadMine(){
  try{const recs=await mineTx("readonly",st=>st.getAll());
    for(const r of (recs||[]).sort((a,b)=>a.added-b.added))if(r&&r.blob)TRACKS.push(mineTrack(r));
    if(cfg.id){const k=TRACKS.findIndex(t=>t.id===cfg.id);if(k>=0&&!playing)cfg.t=k}
    rerenderList()}catch(_){}
}
async function addMine(files){
  let n=0;
  for(const f of files){
    if(!f||!/^audio\//.test(f.type||"")&&!/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i.test(f.name))continue;
    mineMsg("Guardando «"+f.name+"»…");
    try{
      if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
      const rec={id:"mine-"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:f.name.replace(/\.[^.]+$/,"").replace(/[_]+/g," ").trim()||"Canción",blob:f,duration:await mediaDuration(f),added:Date.now()};
      await mineTx("readwrite",st=>st.put(rec));TRACKS.push(mineTrack(rec));n++;
    }catch(e){mineMsg("No se pudo guardar «"+f.name+"». Puede que no quede espacio en el dispositivo.");rerenderList();return}
  }
  rerenderList();mineMsg(n?(n===1?"Canción añadida.":n+" canciones añadidas.")+" Se guardan solo en este dispositivo.":"Elige archivos de audio (MP3, M4A, OGG, WAV…).");
}
async function removeMine(id){
  const k=TRACKS.findIndex(t=>t.id===id&&t.mine);if(k<0)return;
  const cur=TRACKS[cfg.t]?.id;if(playing&&(k===cfg.t||(pending&&pending.i===k)))pause();
  try{await mineTx("readwrite",st=>st.delete(id))}catch(_){}
  const [t]=TRACKS.splice(k,1);try{URL.revokeObjectURL(t.url)}catch(_){}
  for(const d of decks){if(d.index>=k){if(d!==active||!playing){d.audio.removeAttribute("src");d.index=-1}else d.index--}}
  const keep=TRACKS.findIndex(x=>x.id===cur);cfg.t=keep>=0?keep:Math.min(cfg.t,TRACKS.length-1);save();
  rerenderList();mineMsg("Canción quitada de este dispositivo.");
}

function status(m){statusMsg=m;ui()}
function ui(){
  if(!btn)return;
  btn.classList.toggle("on",playing);btn.setAttribute("aria-pressed",(playing)?"true":"false");
  btn.ariaLabel=playing?"Pausar lluvia":"Reproducir lluvia";
  btn.title=(playing?"Lluvia: sonando":"Lluvia en pausa")+" · Un toque: reproducir/pausar · Dos: siguiente · Mantén pulsado: lista";
  btn.setAttribute("aria-expanded",String(!pop.hidden));
  if(!pop.hidden){
    pop.querySelectorAll("[data-rt]").forEach(b=>b.setAttribute("aria-current",+b.dataset.rt===cfg.t?"true":"false"));
    pop.querySelectorAll("[data-rt] .ix").forEach(s=>{const i=+s.closest("[data-rt]").dataset.rt;s.textContent=i===cfg.t?(playing?"♪":"•"):i+1});
    const p=pop.querySelector("[data-rain=toggle]");p.innerHTML=(playing)?IC.pause:IC.play;p.setAttribute("aria-label",playing?"Pausa":"Play");
    pop.querySelector(".rain-st").textContent=busy?"Cargando grabación…":statusMsg||(playing?(ducked?"Más baja mientras suena la lectura":"Sonando: "+TRACKS[cfg.t].name):"En pausa");
  }
  const sheetOpen=!!document.querySelector(".sheet-bg");
  mini.hidden=!((playing)&&sheetOpen&&pop.hidden);
  mini.querySelector("button").setAttribute("aria-label","Pausar la lluvia");
}
function openPop(){if(!playing)preloadWall();pop.hidden=false;ui();pop.querySelector("[data-rain=toggle]").focus()}
function closePop(){pop.hidden=true;ui()}
// Single tap is delayed just long enough to disambiguate a double tap.
// Unlock the existing audio context inside the trusted pointer gesture.
const TAP_WINDOW=330,HOLD_MS=550;
function nextFromControl(){
  const wasPlaying=playing;go(1);if(!wasPlaying)play();
}
function installTapControl(control,{menu=false,hideMenu=false}={}){
  let tapTimer=0,holdTimer=0,held=false,ignoreNextClick=false,origin=null;
  const cancelTap=()=>{clearTimeout(tapTimer);tapTimer=0};
  const cancelHold=()=>{clearTimeout(holdTimer);holdTimer=0;origin=null};
  const single=()=>{if(hideMenu&&!pop.hidden)closePop();toggle()};
  const advance=()=>{if(hideMenu&&!pop.hidden)closePop();nextFromControl()};
  const showMenu=()=>{cancelTap();cancelHold();held=true;ignoreNextClick=true;if(pop.hidden)openPop()};
  control.style.touchAction="manipulation";
  control.title="Un toque: reproducir/pausar · Dos: siguiente"+(menu?" · Mantén pulsado: lista":"");
  control.setAttribute("aria-keyshortcuts",menu?"ArrowDown ArrowRight ArrowLeft":"ArrowRight ArrowLeft");
  if(menu){
    control.addEventListener("pointerdown",e=>{
      if(!e.isPrimary||e.button!==0)return;
      cancelHold();held=false;ignoreNextClick=false;origin={x:e.clientX,y:e.clientY};
      holdTimer=setTimeout(showMenu,HOLD_MS);
    });
    control.addEventListener("pointermove",e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>12)cancelHold()});
    control.addEventListener("pointerup",cancelHold);
    control.addEventListener("pointercancel",cancelHold);
    control.addEventListener("pointerleave",cancelHold);
    control.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();showMenu()});
  }
  control.addEventListener("click",e=>{
    e.stopPropagation();
    if(ignoreNextClick||held){ignoreNextClick=false;held=false;return}
    if(e.detail===0){cancelTap();single();return}
    if(tapTimer){cancelTap();advance();return}
    if(!playing){ensure();ctx?.resume().catch(()=>{})}
    tapTimer=setTimeout(()=>{tapTimer=0;single()},TAP_WINDOW);
  });
  control.addEventListener("dblclick",e=>{e.preventDefault();e.stopPropagation()});
  control.addEventListener("keydown",e=>{
    if(menu&&(e.key==="ArrowDown"||e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10"))){e.preventDefault();cancelTap();cancelHold();if(pop.hidden)openPop();return}
    if(e.key==="ArrowRight"){e.preventDefault();cancelTap();advance()}
    if(e.key==="ArrowLeft"){e.preventDefault();cancelTap();go(-1)}
  });
}
function mount(){
  const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
  btn=document.getElementById("rainOpen");
  if(!btn){const head=document.querySelector("header.top");if(!head)return;btn=document.createElement("button");btn.className="iconbtn";btn.type="button";btn.id="rainOpen";head.insertBefore(btn,document.getElementById("themeOpen"))}
  btn.innerHTML=IC.rain;btn.setAttribute("aria-haspopup","dialog");
  pop=document.createElement("div");pop.className="rain-pop";pop.hidden=true;pop.setAttribute("role","dialog");pop.setAttribute("aria-label","Música y sonidos para estudiar");
  pop.innerHTML=`<h3>🌧️ Música y lluvia para estudiar<button class="iconbtn x" type="button" data-rain="close" aria-label="Cerrar">×</button></h3>
  <ul class="rain-list">${listHTML()}</ul>
  <div class="rain-mine"><button class="btn small soft" type="button" data-rain="add">➕ Añadir canciones de este dispositivo</button><input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.opus" multiple hidden data-rain="file"><p class="small muted rain-mine-st" aria-live="polite">Se guardan solo en este dispositivo y funcionan sin conexión.</p></div>
  <div class="rain-ctl"><button class="btn play" type="button" data-rain="toggle" aria-label="Play">${IC.play}</button></div>
  <div class="small muted rain-st" style="text-align:center" aria-live="polite"></div>
  <label class="rain-vol">🔈<input type="range" min="0" max="100" value="${Math.round(cfg.v*100)}" data-rain="vol" aria-label="Volumen">🔊</label>
  <label class="rain-auto"><input type="checkbox" data-rain="auto" ${cfg.auto?"checked":""}>Pasar a la siguiente al terminar</label>
  
  <details class="rain-credit"><summary>Créditos de las grabaciones</summary><ul>${creditHTML()}</ul></details>`;
  document.body.appendChild(pop);
  mini=document.createElement("div");mini.className="rain-mini";mini.hidden=true;
  mini.innerHTML=`🌧️<button class="iconbtn" type="button" data-rain="toggle" aria-label="Pausar la lluvia">${IC.pause}</button>`;
  document.body.appendChild(mini);
  installTapControl(btn,{menu:true,hideMenu:true});
  installTapControl(pop.querySelector(".rain-ctl [data-rain=toggle]"));
  installTapControl(mini.querySelector("[data-rain=toggle]"));
  const act=e=>{const b=e.target.closest("[data-rain],[data-rt],[data-rdel]");if(!b)return;e.stopPropagation();
    if(b.dataset.rdel!=null){removeMine(b.dataset.rdel);return}
    if(b.dataset.rt!=null){const i=+b.dataset.rt;if(i===cfg.t&&playing)return;pick(i);if(!playing)play();return}
    const a=b.dataset.rain;if(a==="toggle")toggle();else if(a==="close")closePop();else if(a==="add")pop.querySelector("[data-rain=file]").click()};
  pop.addEventListener("click",act);mini.addEventListener("click",act);
  pop.querySelector("[data-rain=vol]").addEventListener("input",e=>setVol(e.target.value/100));
  pop.querySelector("[data-rain=file]").addEventListener("change",e=>{const f=[...e.target.files];e.target.value="";addMine(f)});
  pop.querySelector("[data-rain=auto]").addEventListener("change",e=>{cfg.auto=e.target.checked;save();preloadNext()});
  document.addEventListener("click",e=>{if(!pop.hidden&&!pop.contains(e.target)&&e.target!==btn)closePop()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){closePop();btn.focus()}
    if(e.ctrlKey&&e.altKey&&(e.key==="l"||e.key==="L")){e.preventDefault();toggle()}});
  new MutationObserver(ui).observe(document.body,{childList:true});const root=document.getElementById("sheetRoot");if(root)new MutationObserver(ui).observe(root,{childList:true});
  ui();loadMine();
}
window.RAIN={toggle,play,pause,next:()=>go(1),prev:()=>go(-1),duck,get tracks(){return TRACKS.map(t=>({id:t.id,name:t.name,mine:!!t.mine,url:t.url||null,duration:t.duration}))},get current(){return {id:TRACKS[cfg.t].id,external:false,playing,busy,ducked,volume:cfg.v,time:active?.audio.currentTime||0,crossfading:!!outgoing,queued:standby()?.index??-1,ready:standby()?.audio.readyState??0}}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();
