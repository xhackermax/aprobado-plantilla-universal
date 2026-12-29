const C="study-template-shell-ff3b2ea01a48", M="study-template-media-ff3b2ea01a48";
const SHELL=["./", "audio/reader-r14-manifest.json", "audio/reader-r14.js", "audio/reader-resolution-v1.js", "celebrate.js", "config.js", "data/cheat-recovery.json", "data/lesson-development.json", "data/lesson-review.json", "data/subjects.json", "guia.html", "gzip-fallback.LICENSE.txt", "gzip-fallback.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "lessons/anim.js", "lessons/glossary.js", "lessons/link.js", "lessons/priority.js", "lessons/review.js", "lessons/visuals.js", "manifest.json", "microfx.js", "music-tracks.js", "qr-license.txt", "qr.js", "rain.js", "recover.js", "recuperar.html", "sync.js"], MEDIA=["media/forest-winter-dusk-v1.webp", "media/music/canciones.json", "media/music-nature-v1-boardwalk-4k.webp", "media/music-nature-v1-boardwalk-phone.webp", "media/music-nature-v1-boardwalk-portrait-preview.webp", "media/music-nature-v1-boardwalk-tablet-l.webp", "media/music-nature-v1-boardwalk-tablet-p.webp", "media/music-nature-v1-boardwalk-wide-preview.webp", "media/music-nature-v1-gorge-4k.webp", "media/music-nature-v1-gorge-phone.webp", "media/music-nature-v1-gorge-portrait-preview.webp", "media/music-nature-v1-gorge-tablet-l.webp", "media/music-nature-v1-gorge-tablet-p.webp", "media/music-nature-v1-gorge-wide-preview.webp", "media/music-nature-v1-torii-4k.webp", "media/music-nature-v1-torii-phone.webp", "media/music-nature-v1-torii-portrait-preview.webp", "media/music-nature-v1-torii-tablet-l.webp", "media/music-nature-v1-torii-tablet-p.webp", "media/music-nature-v1-torii-wide-preview.webp", "media/music-tokyo-rain-v1-4k.webp", "media/music-tokyo-rain-v2-phone.webp", "media/music-tokyo-rain-v2-portrait-preview.webp", "media/music-tokyo-rain-v2-tablet-l.webp", "media/music-tokyo-rain-v2-tablet-p.webp", "media/music-tokyo-rain-v2-wide-preview.webp", "media/music-winter-v1-1.webp", "media/music-winter-v1-2.webp", "media/music-winter-v1-3.webp", "media/music-winter-v1-4.webp", "media/music-winter-v1-5.webp", "media/music-winter-v2-1-4k.webp", "media/music-winter-v2-2-4k.webp", "media/music-winter-v2-3-4k.webp", "media/music-winter-v2-4-4k.webp", "media/music-winter-v2-5-4k.webp", "media/music-winter-v3-1-phone.webp", "media/music-winter-v3-1-portrait-preview.webp", "media/music-winter-v3-1-tablet-l.webp", "media/music-winter-v3-1-tablet-p.webp", "media/music-winter-v3-2-phone.webp", "media/music-winter-v3-2-portrait-preview.webp", "media/music-winter-v3-2-tablet-l.webp", "media/music-winter-v3-2-tablet-p.webp", "media/music-winter-v3-3-phone.webp", "media/music-winter-v3-3-portrait-preview.webp", "media/music-winter-v3-3-tablet-l.webp", "media/music-winter-v3-3-tablet-p.webp", "media/music-winter-v3-4-phone.webp", "media/music-winter-v3-4-portrait-preview.webp", "media/music-winter-v3-4-tablet-l.webp", "media/music-winter-v3-4-tablet-p.webp", "media/music-winter-v3-5-phone.webp", "media/music-winter-v3-5-portrait-preview.webp", "media/music-winter-v3-5-tablet-l.webp", "media/music-winter-v3-5-tablet-p.webp", "media/rain-long-v2-porche.mp3", "media/rain-long-v2-suave.mp3", "media/rain-long-v2-tejado.mp3", "media/rain-long-v2-tormenta.mp3"];

self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("study-template-shell-")&&k!==C||k.startsWith("study-template-media-")&&k!==M).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{
  if(e.data?.type!=="CACHE_OFFLINE_MEDIA")return;
  const port=e.ports[0];
  e.waitUntil((async()=>{try{const cache=await caches.open(M);let n=0;for(const f of MEDIA){if(!await cache.match(f))await cache.add(f);port.postMessage({message:"Recursos guardados: "+(++n)+"/"+MEDIA.length})}port.postMessage({message:"Recursos offline guardados en este dispositivo."})}catch(err){port.postMessage({message:"No se completó el guardado. Revisa conexión y espacio disponible."})}})())
});
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==self.location.origin)return;
 e.respondWith((async()=>{
 const mi=MEDIA.includes(u.pathname.replace(/^\//,""));
 const cache=await caches.open(mi?M:C);
 const cached=await cache.match(r.url,{ignoreSearch:true});
 if(r.headers.has("Range")){
   if(!cached)return fetch(r);
   const b=await cached.blob(),m=/^bytes=(\d+)-(\d*)$/.exec(r.headers.get("Range")||"");
   if(!m)return fetch(r);
   const a=Number(m[1]),z=m[2]?Math.min(Number(m[2]),b.size-1):b.size-1;
   if(a>z||a>=b.size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+b.size}});
   return new Response(b.slice(a,z+1),{status:206,headers:{"Content-Type":b.type||"audio/mpeg","Content-Range":"bytes "+a+"-"+z+"/"+b.size,"Content-Length":String(z-a+1),"Accept-Ranges":"bytes"}});
 }
 if(cached)return cached;
 try{const resp=await fetch(r);if(resp.ok&&resp.status===200)await cache.put(r,resp.clone());return resp}catch(err){
   if(r.mode==="navigate"){const fallback=await cache.match("index.html");if(fallback)return fallback}
   return new Response("No disponible sin conexión",{status:503})
 }
 })());
});
