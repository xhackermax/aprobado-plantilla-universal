/* Reviewed public-license figures and static copies of the original atlas.
   Images and captions sit outside narrated text so the timing is unchanged. */
(function(G){
"use strict";
const FIGURES=[];
const BASE="img/";
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active=null,origin=null;
function close(){
 if(active){const d=active;active=null;if(d.open)d.close();d.remove()}
 if(origin?.isConnected)origin.focus({preventScroll:true});origin=null
}
function show(src,title,caption,from){
 close();origin=from;
 const d=document.createElement('dialog');d.className='study-image-dialog';d.setAttribute('aria-label',title);
 const head=document.createElement('div');head.className='study-image-head';
 const h=document.createElement('h3');h.textContent=title;head.append(h);
 const b=document.createElement('button');b.type='button';b.className='iconbtn';b.setAttribute('aria-label','Cerrar imagen');b.textContent='×';b.onclick=close;head.append(b);
 const im=document.createElement('img');im.src=src;im.alt=title;im.decoding='async';
 const p=document.createElement('p');p.textContent=caption;
 d.append(head,im,p);document.body.append(d);active=d;d.showModal();b.focus();
 d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
 d.addEventListener('cancel',e=>{e.preventDefault();close()})
}
function makeButton(src,title,caption,lazy=true){
 const b=document.createElement('button');b.type='button';b.className='study-image-btn';b.setAttribute('aria-label','Ampliar: '+title);
 const im=document.createElement('img');im.src=src;im.alt=title;im.loading=lazy?'lazy':'eager';im.decoding='async';b.append(im);
 b.addEventListener('click',e=>{e.stopPropagation();show(src,title,caption,b)});
 return b
}
function figure(d){
 const fig=document.createElement('figure');fig.className='study-image-card';fig.dataset.studyExternal=d.file;
 const b=makeButton(BASE+encodeURIComponent(d.file),d.title,d.caption);
 const cap=document.createElement('figcaption');
 cap.innerHTML='<b>'+escape(d.title)+'</b><p>'+escape(d.caption)+'</p><small>'+escape(d.credit)+' · <a href="'+escape(d.source)+'" target="_blank" rel="noopener noreferrer">Original</a> · <a href="'+escape(d.licenseUrl)+'" target="_blank" rel="noopener noreferrer">'+escape(d.license)+'</a> · '+escape(d.adaptation)+'</small>';
 fig.append(b,cap);return fig
}
function staticAtlas(root){
 for(const atlas of root.querySelectorAll('[data-autopsy-atlas]')){
  if(atlas.dataset.comparisonMounted)continue;atlas.dataset.comparisonMounted='1';
  const d=document.createElement('details');d.className='study-static-gallery';
  const sum=document.createElement('summary');const cards=[...atlas.querySelectorAll('[data-incision]')];sum.textContent='Comparar '+cards.length+' técnicas en láminas estáticas';d.append(sum);
  const p=document.createElement('p');p.className='small muted';p.textContent='Trayectos completos: rojo, piel; azul, plano óseo cuando se representa. Pulsa una lámina para ampliarla.';d.append(p);
  const grid=document.createElement('div');grid.className='study-compare-grid';
  for(const card of cards){
   const svg=card.querySelector('svg.atlas-drawing');if(!svg)continue;
   const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
   clone.querySelectorAll('animate,animateMotion,animateTransform,set').forEach(x=>x.remove());
   clone.querySelectorAll('.atlas-motion').forEach(x=>x.setAttribute('stroke-dashoffset','0'));
   const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
   const title=card.querySelector('h4')?.textContent||'Incisión';
   const cap=[card.querySelector('.atlas-info')?.textContent,card.querySelector('.atlas-detail')?.textContent].filter(Boolean).join(' ');
   const f=document.createElement('figure');f.dataset.studyStatic=card.dataset.incision;f.className='study-static-card';f.append(makeButton(url,title,cap));
   const label=document.createElement('figcaption');label.textContent=title;f.append(label);grid.append(f)
  }
  d.append(grid);atlas.after(d)
 }
}
function mount(root,sid,tid){
 if(!root||root.dataset.visualsMounted)return;root.dataset.visualsMounted='1';
 staticAtlas(root);
 const rows=FIGURES.filter(x=>x.sid===sid&&x.tid===tid),by=new Map();
 for(const d of rows){if(!by.has(d.si))by.set(d.si,[]);by.get(d.si).push(d)}
 for(const [si,list] of by){
   const section=root.querySelector('#ls-'+si);if(!section)continue;
   const group=document.createElement('section');group.className='study-visuals';
   const h=document.createElement('h4');h.textContent='Láminas de referencia';group.append(h);
   const grid=document.createElement('div');grid.className='study-visual-grid';for(const d of list)grid.append(figure(d));group.append(grid);
   const anchor=section.querySelector('[data-narration-part="body'+si+'"]');anchor?anchor.after(group):section.append(group)
 }
}
const style=document.createElement('style');style.textContent=`
.study-visuals{margin:12px 0 16px}.study-visuals h4{margin:0 0 9px;color:var(--accent-text);font-size:1rem}.study-visual-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}.study-image-card,.study-static-card{margin:0;min-width:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface)}.study-image-btn{display:flex;align-items:center;justify-content:center;cursor:zoom-in;border:0;padding:0;width:100%;background:#fff;min-height:0}.study-image-btn img{display:block;width:100%;height:auto;max-height:360px;object-fit:contain;object-position:center;background:white}.study-image-card figcaption{padding:10px 12px;color:var(--ink);font-size:.89rem;line-height:1.55}.study-image-card figcaption b{display:block;color:var(--accent-text)}.study-image-card figcaption p{margin:5px 0 8px}.study-image-card figcaption small{font-size:.7rem;line-height:1.4;color:var(--muted);overflow-wrap:anywhere}.study-image-card a{color:var(--accent-text)}
.study-static-gallery{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:12px 0}.study-static-gallery summary{cursor:pointer;color:var(--accent-text);font-weight:700}.study-static-gallery p{margin:7px 0}.study-compare-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px}.study-static-card .study-image-btn{background:#20323a}.study-static-card img{background:#20323a;max-height:none}.study-static-card figcaption{font-size:.8rem;text-align:center;padding:6px;line-height:1.35;color:var(--ink)}
.study-image-dialog{width:min(900px,calc(100vw - 24px));max-width:95vw;max-height:92dvh;background:var(--surface);color:var(--ink);border:1px solid var(--accent);border-radius:14px;padding:12px;overflow:auto;box-sizing:border-box}.study-image-dialog::backdrop{background:#000c}.study-image-head{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px}.study-image-head h3{margin:0;color:var(--accent-text);font-size:1rem}.study-image-dialog img{display:block;width:100%;height:auto;max-height:70dvh;object-fit:contain;background:white;border-radius:8px}.study-image-dialog p{font-size:.85rem;line-height:1.5;margin:8px 0 0}
@media(max-width:600px){.study-visual-grid{grid-template-columns:1fr}.study-compare-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;document.head.append(style);
G.STUDY_VISUALS={mount,close,figures:FIGURES}
})(window);
