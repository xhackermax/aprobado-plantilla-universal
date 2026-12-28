/* Glosario contextual. Las definiciones son una capa de estudio independiente
   del texto narrado; no modifican palabras, offsets de marcado ni claves de audio. */
(function(G){
"use strict";
const entries=window.STUDY_CONFIG.glossary||[];
const vocabulary=window.STUDY_CONFIG.vocabulary||[];
const maps=new Map(),patterns=new Map(),wordMap=new Map();
for(const [kind,terms,desc] of vocabulary)for(const term of terms)wordMap.set(term.toLocaleLowerCase("es"),{term,full:terms[0],desc,canonical:"word:"+terms[0],kind:"word",neutral:kind==="n"});
const wordPattern=new RegExp("(?<![\\p{L}\\p{N}])(?:"+[...wordMap.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")(?![\\p{L}\\p{N}])","giu");
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function initScope(sid){if(maps.has(sid))return;
 const map=new Map();
 for(const [scope,aliases,full,desc] of entries)if(scope==="*"||scope===sid)for(const term of aliases)map.set(term,{term,full,desc,canonical:aliases[0],kind:"abbr"});
 maps.set(sid,map);
 const words=[...map.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 patterns.set(sid,new RegExp('(?<![\\p{L}\\p{N}])(?:'+(words.join('|')||'(?!)')+')(?![\\p{L}\\p{N}])','gu'));
}
function matches(sid,text,neutralOnly=false){
 initScope(sid);const re=patterns.get(sid);if(!re)return [];
 const value=String(text||'');
 const candidates=neutralOnly?[]:[...value.matchAll(re)].map(m=>({...maps.get(sid).get(m[0]),term:m[0],index:m.index}));
 for(const m of value.matchAll(wordPattern)){
  const d=wordMap.get(m[0].toLocaleLowerCase('es'));
  if(d&&(!neutralOnly||d.neutral))candidates.push({...d,term:m[0],index:m.index});
 }
 candidates.sort((a,b)=>a.index-b.index||((b.kind==='abbr')-(a.kind==='abbr'))||b.term.length-a.term.length);
 const out=[];let end=0;
 for(const d of candidates){if(d.index<end)continue;out.push(d);end=d.index+d.term.length}
 return out;
}
function inline(sid,text,neutralOnly=false){
 const value=String(text??'');let html='',pos=0;
 for(const d of matches(sid,value,neutralOnly)){html+=esc(value.slice(pos,d.index))+termHtml(d,sid);pos=d.index+d.term.length}
 return html+esc(value.slice(pos))
}
function termHtml(d,sid){
 return '<abbr data-glossary-kind="'+d.kind+'" data-glossary-term="'+esc(d.term)+'" data-glossary-sid="'+esc(sid)+'" tabindex="0" role="button" aria-expanded="false" aria-label="'+esc(d.term+'. Ver significado')+'">'+esc(d.term)+'</abbr>';
}
function neutralHtml(sid,text){return inline(sid,text,true)}
function unique(items){
 const seen=new Set(),out=[];
 for(const item of items)if(!seen.has(item.canonical)){seen.add(item.canonical);out.push(item)}
 return out.sort((a,b)=>a.term.localeCompare(b.term,'es'));
}
function content(items,sid){
 return '<dl class="glossary-list">'+items.map(d=>'<div><dt>'+termHtml(d,sid)+(d.kind==='abbr'?' <span>· '+esc(d.full)+'</span>':'')+'</dt><dd>'+esc(d.desc)+'</dd></div>').join('')+'</dl>';
}
function details(items,cls,label,sid){
 if(!items.length)return '';
 return '<details class="'+cls+' glossary-box"><summary>'+esc(label)+' ('+items.length+')</summary>'+content(items,sid)+'</details>'
}
function questionHtml(q){
 const items=unique(matches(q.sid,[q.q,q.e,...(q.o||[])].join(' ')));
 return details(items.filter(x=>x.kind==='abbr'),'glossary-question','Siglas y abreviaturas de esta pregunta',q.sid)+details(items.filter(x=>x.kind==='word'),'glossary-question','Vocabulario de esta pregunta',q.sid)
}
function neutralHelp(q){
 const items=unique(matches(q.sid,[q.q,...(q.o||[])].join(' '),true));
 return details(items,'glossary-question','Ayuda de vocabulario (español)',q.sid)
}
function mount(root,sid){
 if(!root||!maps.has(sid)||root.dataset.glossaryMounted)return;
 root.dataset.glossaryMounted='1';
 const seenNodes=new Set(),found=[];
 for(const part of root.querySelectorAll('[data-narration-part]')){
  const w=document.createTreeWalker(part,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))seenNodes.add(n)
 }
 for(const n of seenNodes){
  if(!n.parentElement||n.parentElement.closest('svg,script,style,abbr,button,a'))continue;
  const items=matches(sid,n.data);if(!items.length)continue;
  const frag=document.createDocumentFragment();let pos=0;
  for(const d of items){
   if(d.index>pos)frag.append(n.data.slice(pos,d.index));
   const tag=document.createElement('abbr');tag.textContent=d.term;tag.dataset.glossaryTerm=d.term;tag.dataset.glossarySid=sid;tag.dataset.glossaryKind=d.kind;
   tag.tabIndex=0;tag.setAttribute('role','button');tag.setAttribute('aria-label',d.term+'. Ver significado');tag.setAttribute('aria-expanded','false');
   frag.append(tag);pos=d.index+d.term.length;found.push(d)
  }
  if(pos<n.data.length)frag.append(n.data.slice(pos));
  n.replaceWith(frag);
 }
 const items=unique(found);if(!items.length)return;
 const box=document.createElement('div');box.className='glossary-lesson';
 box.innerHTML=details(items.filter(x=>x.kind==='abbr'),'glossary-topic','Siglas y abreviaturas del tema',sid)+details(items.filter(x=>x.kind==='word'),'glossary-vocabulary','Vocabulario en español sencillo',sid)+'<p class="glossary-hint small muted">Pulsa cualquier palabra o sigla con línea punteada para ver qué significa.</p>';
 root.before(box);
}
let current=null;
function closePopup(restore=false){
 if(!current)return;
 const {pop,tag}=current;current=null;pop.remove();tag.setAttribute('aria-expanded','false');if(restore&&tag.isConnected)tag.focus({preventScroll:true})
}
function openPopup(tag){
 const term=tag.dataset.glossaryTerm;const d=tag.dataset.glossaryKind==='word'?wordMap.get(term.toLocaleLowerCase('es')):maps.get(tag.dataset.glossarySid)?.get(term);if(!d)return;
 if(current?.tag===tag){closePopup(true);return}
 closePopup();const pop=document.createElement('aside');pop.className='glossary-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Significado de '+term);
 pop.innerHTML='<div class="glossary-pop-head"><strong>'+esc(term)+'</strong><button type="button" class="iconbtn" aria-label="Cerrar significado">×</button></div>'+(d.kind==='abbr'?'<b>'+esc(d.full)+'</b>':'<b>En palabras sencillas</b>')+'<p>'+esc(d.desc)+'</p>';
 const sheet=tag.closest('.sheet')||document.body;
 sheet.append(pop);tag.setAttribute('aria-expanded','true');current={pop,tag};pop.querySelector('button').addEventListener('click',e=>{e.stopPropagation();closePopup(true)});pop.querySelector('button').focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 const tag=e.target.closest?.('[data-glossary-term]');
 if(tag){if(!window.getSelection()?.isCollapsed)return;e.preventDefault();e.stopPropagation();openPopup(tag)}
 else if(current&&!current.pop.contains(e.target))closePopup()
},true);
document.addEventListener('keydown',e=>{
 const tag=e.target.closest?.('[data-glossary-term]');
 if(tag&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();openPopup(tag)}
 else if(current&&e.key==='Escape'){e.preventDefault();e.stopPropagation();closePopup(true)}
},true);
const style=document.createElement('style');style.textContent=`
.glossary-lesson{margin:0 0 2px}.glossary-box{border:1px solid var(--line);border-radius:11px;padding:9px 12px;background:color-mix(in srgb,var(--accent) 5%,var(--surface));margin:6px 0}.glossary-box summary{cursor:pointer;color:var(--accent-text);font-weight:650;font-size:.92rem}.glossary-hint{margin:4px 2px 0}.glossary-list{margin:10px 0 2px;display:grid;gap:8px}.glossary-list>div{border-top:1px solid var(--line);padding:8px 0 0}.glossary-list dt{font-weight:700;color:var(--accent-text)}.glossary-list dt span{color:var(--ink);font-weight:600}.glossary-list dd{margin:3px 0 0;line-height:1.55;color:var(--ink);font-size:.9rem}
abbr[data-glossary-term]{cursor:pointer;text-decoration:underline dotted var(--accent-text);text-underline-offset:3px;text-decoration-thickness:1.5px;border:0;color:inherit;font-weight:inherit}abbr[data-glossary-term]:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:3px}.glossary-pop{position:fixed;z-index:85;bottom:calc(16px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 32px));max-height:70dvh;overflow:auto;background:var(--surface);color:var(--ink);border:1px solid var(--accent);border-radius:16px;padding:14px 16px;box-shadow:0 12px 45px #0009;box-sizing:border-box}.glossary-pop-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:var(--accent-text)}.glossary-pop p{margin:8px 0 0;line-height:1.6}.glossary-pop .iconbtn{width:36px;height:36px}
`;document.head.append(style);
G.GLOSSARY={mount,questionHtml,matches,unique,entries,vocabulary,inline,neutralHtml,neutralHelp,close:closePopup};
})(window);
