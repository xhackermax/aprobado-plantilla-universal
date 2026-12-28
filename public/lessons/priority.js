/* Explicit exam/important markers extracted from course notes. The original
   educational text and all narration/highlight offsets remain unchanged. */
(function(G){
"use strict";
const rows=[];
const supplement=[];
const byTopic=new Map();
for(const r of rows){const k=r.sid+':'+r.tid;if(!byTopic.has(k))byTopic.set(k,[]);byTopic.get(k).push(r)}
const norm=s=>String(s||'').replace(/\s+/gu,' ').trim();
function find(root,needle,spaceBetween=false){
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n,txt='',points=[];
 function add(c,node,index){
  if(/\s/u.test(c)){if(txt.endsWith(' ')||!txt)return;c=' '}
  txt+=c;points.push({node,index});
 }
 let prev=null;
 while((n=walk.nextNode())){
  if(!n.data||n.parentElement.closest('svg,style,script,.exhot-meta'))continue;
  if(spaceBetween&&prev&&txt&&!txt.endsWith(' ')&&!/^\s/u.test(n.data))add(' ',null,0);
  for(let i=0;i<n.data.length;i++)add(n.data[i],n,i);
  prev=n
 }
 const start=txt.indexOf(needle);if(start<0||txt.indexOf(needle,start+needle.length)>=0)return null;
 const segs=[];
 for(let i=start;i<start+needle.length;i++){
  const p=points[i];if(!p.node)continue;
  const last=segs.at(-1);if(last?.node===p.node)last.end=p.index+1;else segs.push({node:p.node,start:p.index,end:p.index+1})
 }
 return segs.length?segs:null;
}
function tag(el,r){
 el.classList.add('exhot','source-priority');
 const legacy=el.getAttribute('title');
 el.title=(legacy?legacy+' · ':'')+(r.kind==='exam'?'EXAMEN':r.kind==='visual'?'SUBRAYADO':'IMPORTANTE')+' en '+r.source+' · '+r.head;
 el.dataset.priorityMarker=r.id;el.dataset.priorityKind=r.kind;
}
function badge(r){
 const x=document.createElement('span');x.className='exhot-meta source-priority-badge';
 const label=r.kind==='exam'?'EXAMEN · apuntes, año no indicado':r.kind==='visual'?'SUBRAYADO · apuntes':'IMPORTANTE · apuntes';
 x.dataset.examLabel=label;x.dataset.priorityLabel=r.id;x.setAttribute('role','note');x.setAttribute('aria-label',label+' · '+r.source);x.title=r.source+' · '+r.head;return x
}
function apply(root,r){
 const part=r.part||"body"+r.si;const body=[...root.querySelectorAll("[data-narration-part]")].find(el=>el.dataset.narrationPart===part);if(!body)return false;
 const needle=norm(r.match);const parts=find(body,needle)||find(body,needle,true);if(!parts)return false;
 if(r.head==='Tabla función/parafunción'){
  const table=parts[0].node.parentElement.closest('table');
  if(table){for(const cell of table.querySelectorAll('th,td'))tag(cell,r);table.after(badge(r));return true}
 }
 const spans=[];
 for(const {node,start,end} of parts.reverse()){
  if(!node.parentElement||end>node.length)return false;
  if(end<node.length)node.splitText(end);
  const piece=start?node.splitText(start):node;
  const span=document.createElement('span');tag(span,r);piece.replaceWith(span);span.append(piece);spans.unshift(span)
 }
 spans.at(-1).after(badge(r));return true
}
function mount(root,sid,tid){
 if(!root||root.dataset.priorityMounted)return [];
 const revealed=root.dataset.examUnlocked==='yes';
 const extra=supplement.filter(x=>x[0]===sid&&x[1]===tid);
 if(extra.length){
  const block=document.createElement('details');block.className='priority-supplement glossary-box';
  const summary=document.createElement('summary');summary.textContent='Notas complementarias de consulta ('+extra.length+')';block.append(summary);
  const note=document.createElement('p');note.className='small muted';note.textContent='Aclaraciones adicionales; no forman parte del audio sincronizado.';block.append(note);
  for(const [,,head,text,source,url,kind] of extra){
   const card=document.createElement('article');card.className='priority-extra';
   const title=document.createElement('b');title.textContent=head;card.append(title);
   const p=document.createElement('p');p.textContent=text;card.append(p);
   if(revealed){p.classList.add('exhot');p.title=source;const b=document.createElement('span');b.className='exhot-meta';b.dataset.examLabel=kind==='exam'?'EXAMEN · apuntes, año no indicado':'IMPORTANTE · apuntes';card.append(b)}
   const a=document.createElement('a');a.textContent='Fuente de consulta';a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.className='small';card.append(a);block.append(card)
  }
  root.after(block)
 }
 if(!revealed)return [];
 root.dataset.priorityMounted='1';
 const list=byTopic.get(sid+':'+tid)||[],ok=[];
 for(const r of list)if(apply(root,r))ok.push(r.id);
 if(ok.length){
  const legend=root.querySelector('.exhot-leg');
  if(legend){const tag=document.createElement('span');tag.className='priority-legend';tag.dataset.priorityLegend=String(ok.length);tag.setAttribute('aria-label',ok.length+' marcas explícitas EXAMEN, IMPORTANTE o SUBRAYADO');legend.append(tag)}
 }
 return ok
}
const style=document.createElement('style');style.textContent=`
.priority-extra{border-top:1px solid var(--line);padding:10px 0}.priority-extra p{margin:5px 0;line-height:1.55}.source-priority{text-decoration-color:#ff2d3d}.source-priority-badge{font-size:.68rem}.priority-legend::after{content:" · " attr(data-priority-legend) " marcas EXAMEN / IMPORTANTE / SUBRAYADO de los apuntes."}
`;document.head.append(style);
G.STUDY_PRIORITY={mount,rows};
})(window);
