"""Rebuild service worker manifest after changing content or media."""
from pathlib import Path
import json,hashlib
p=Path(__file__).parent/'public'

# Canciones extra: todo archivo de audio en public/media/music/ entra en la lista de rain.js.
# Nombre, autor, licencia, duración y fondo («wall»: "tokyo" o "rain") se toman de
# public/media/music/canciones.json si el archivo aparece allí; si no, del nombre del archivo.
import re,shutil,subprocess
AUDIO=('.mp3','.m4a','.aac','.ogg','.oga','.opus','.wav','.flac','.webm')
def _dur(f):
    if not shutil.which('ffprobe'):return 0
    try:return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(f)],capture_output=True,text=True,timeout=60).stdout.strip() or 0)
    except Exception:return 0
mdir=p/'media'/'music';meta={}
if (mdir/'canciones.json').exists():
    meta={x['file']:x for x in json.loads((mdir/'canciones.json').read_text(encoding='utf-8')) if isinstance(x,dict) and x.get('file')}
extra=[]
for f in (sorted(mdir.iterdir()) if mdir.exists() else []):
    if not f.is_file() or f.suffix.lower() not in AUDIO:continue
    m=meta.get(f.name,{})
    extra.append({'id':'music-'+re.sub(r'[^a-z0-9]+','-',f.stem.lower()).strip('-'),
        'name':m.get('name') or re.sub(r'[-_]+',' ',f.stem).strip().capitalize(),
        'author':m.get('author','Audio propio'),'license':m.get('license',''),'source':m.get('source',''),
        'url':'media/music/'+f.name,'duration':float(m.get('duration') or _dur(f) or 0),
        'wall':'tokyo' if m.get('wall')=='tokyo' else 'rain'})
(p/'music-tracks.js').write_text('/* Generado por build-offline.py a partir de public/media/music/. No editar a mano. */\nwindow.EXTRA_TRACKS='+json.dumps(extra,ensure_ascii=False,indent=1)+';\n',encoding='utf-8')
print('Canciones extra:',len(extra),'·',', '.join(x['name'] for x in extra) or 'ninguna (pon archivos en public/media/music/)')
shell=['./']+[x.relative_to(p).as_posix() for x in sorted(p.rglob('*')) if x.is_file() and x.name not in ('sw.js','offline-manifest.json') and not x.relative_to(p).as_posix().startswith('media/') and x.suffix not in ('.mp3','.m4a','.ogg','.webm','.mp4')]
media=[x.relative_to(p).as_posix() for x in sorted(p.rglob('*')) if x.is_file() and (x.relative_to(p).as_posix().startswith('media/') or x.suffix in ('.mp3','.m4a','.ogg','.webm','.mp4'))]
v=hashlib.sha256(b''.join(x.read_bytes() for x in sorted(p.rglob('*')) if x.is_file() and x.name not in ('sw.js','offline-manifest.json'))).hexdigest()[:12]
(p/'offline-manifest.json').write_text(json.dumps({'shell':shell,'media':media,'version':v},indent=2))
(p/'sw.js').write_text('const C="study-template-shell-'+v+'", M="study-template-media-'+v+'";\nconst SHELL='+json.dumps(shell)+', MEDIA='+json.dumps(media)+';\n'+'''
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
 const mi=MEDIA.includes(u.pathname.replace(/^\\//,""));
 const cache=await caches.open(mi?M:C);
 const cached=await cache.match(r.url,{ignoreSearch:true});
 if(r.headers.has("Range")){
   if(!cached)return fetch(r);
   const b=await cached.blob(),m=/^bytes=(\\d+)-(\\d*)$/.exec(r.headers.get("Range")||"");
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
''')
