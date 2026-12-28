/* Enlaza cada pregunta con el párrafo de la lección que la explica.
   Busca por palabras compartidas (pregunta + respuesta correcta + explicación) ponderadas por rareza (IDF),
   solo dentro del tema asignado a la pregunta. Si no hay correspondencia suficiente, no inventa un apartado. */
(function(G){
const STOP=new Set("para porque segun sobre entre desde hasta como cuando donde cual cuales quien este esta estos estas esto todo toda todos todas otra otro otros otras puede pueden debe deben tiene tienen hace hacer muy mas menos tambien pero sino solo sola siempre nunca entonces cada mismo misma sean sera seria hay estan esta son ser fue han hasta antes despues luego ademas aunque mientras tanto tras segun ningun ninguna alguna alguno algunos cuanto cuanta mucho mucha poco poca bien mal ella ellos ellas suele suelen cosa forma tipo tipos caso casos parte partes vez veces tema temas respuesta correcta opcion opciones verdadera falsa incorrecta afirmacion senale indique todas ninguna anteriores siguiente siguientes".split(" "));
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const strip=h=>String(h||"").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
function toks(s){const out=[];for(let w of norm(s).split(/[^a-z0-9ñ,]+/)){w=w.replace(/^,+|,+$/g,"");if(!w)continue;
  if(/^\d/.test(w)){out.push(w.replace(/,/g,"."));continue}
  w=w.replace(/,/g,"");if(w.length<4||STOP.has(w))continue;out.push(w.slice(0,6))}return out}
const IDX={};
function blocks(html){const out=[];html=String(html);
  html=html.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi,(m,inner)=>{const rows=inner.split(/<tr[^>]*>/i).slice(1);let head=null;
    rows.forEach(r=>{const cells=r.split(/<t[hd][^>]*>/i).slice(1).map(strip);if(/<th/i.test(r)&&!head){head=cells;return}
      out.push(cells.map((c,i)=>c?(head&&head[i]?head[i]+": ":"")+c:"").filter(Boolean).join(" · "))});return "<p>"});
  String(html).split(/<(?:p|li)\b[^>]*>/i).map(strip).filter(t=>t.length>12).forEach(t=>out.push(t));
  return out.length?out:[strip(html)]}
function build(sid){
  if(IDX[sid])return IDX[sid];const L=(G.LEC||{})[sid];if(!L)return null;
  const B=[],df={};
  for(const tid in L){L[tid].secs.forEach((s,si)=>{blocks(s.html).forEach((txt,bi)=>{
    const tk=toks(s.h+" "+s.h+" "+txt),set=new Set(tk);set.forEach(w=>df[w]=(df[w]||0)+1);
    B.push({tid,si,bi,h:strip(s.h),txt,set,len:tk.length,bodySet:new Set(toks(txt)),bodyTokens:toks(txt)})})});
    (L[tid].exam||[]).forEach(e=>{const tk=toks(e),set=new Set(tk);set.forEach(w=>df[w]=(df[w]||0)+1);B.push({tid,si:-1,bi:0,h:"Lo que más cae en el examen",txt:strip(e),set,len:tk.length})})}
  const N=B.length,idf=w=>Math.log(1+N/(df[w]||.5));
  return IDX[sid]={B,idf};
}
function find(q){
  if(q._lk!==undefined)return q._lk;
  const I=build(q.sid);if(!I)return null;
  const wq={};const add=(s,k)=>toks(s).forEach(w=>wq[w]=Math.max(wq[w]||0,k));
  q.o.forEach(o=>add(o,.4));add(q.q,1.3);add(q.e,1);add(q.o[q.a],1.5);
  const own=G.LEC[q.sid][q.t]?q.t:null;if(!own)return null;let best=null,bs=0;
  const stem=toks(q.q).filter(w=>!/^\d/.test(w)),answer=toks(q.o[q.a]).filter(w=>!/^\d/.test(w)),key=new Set([...stem,...answer]);
  const pairs=new Set(stem.slice(1).map((w,i)=>stem[i]+" "+w));
  for(const b of I.B){if(b.tid!==own||b.si<0)continue;
    const shared=[...key].filter(w=>b.bodySet.has(w));if(shared.length<2)continue;
    const ansMatches=[...new Set(answer)].filter(w=>b.bodySet.has(w)).length;
    const exactPair=b.bodyTokens.slice(1).some((w,i)=>pairs.has(b.bodyTokens[i]+" "+w));
    if(ansMatches<Math.min(2,new Set(answer).size)&&!exactPair)continue;
    let sc=0;for(const w in wq)if(b.set.has(w))sc+=wq[w]*I.idf(w);
    if(!sc)continue;sc=sc/Math.pow(1+b.len,.15);
    if(sc>bs){bs=sc;best=b}}
  const sec=best;
  const res=best&&bs>=4?{tid:sec.tid,si:sec.si,bi:sec.bi,h:sec.h,txt:best.txt,fromExam:best.si<0,score:bs,words:Object.keys(wq).filter(w=>!/^\d/.test(w)||w.length>1).sort((x,y)=>I.idf(y)*wq[y]-I.idf(x)*wq[x]).slice(0,7)}:null;
  q._lk=res;return res;
}
function hl(txt,words){const W=new Set(words);return txt.split(/(\s+)/).map(t=>{const k=toks(t)[0];return k&&W.has(k)?"<mark>"+t.replace(/[<>&]/g,"")+"</mark>":t.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]))}).join("")}
function snippet(lk,max=300){let t=lk.txt;if(t.length>max){const W=new Set(lk.words);const sents=t.split(/(?<=[.;:])\s+/);let bi=0,bsc=-1;sents.forEach((s,i)=>{const sc=toks(s).filter(w=>W.has(w)).length;if(sc>bsc){bsc=sc;bi=i}});
  let out=sents[bi];let i=bi+1;while(i<sents.length&&out.length+sents[i].length<max){out+=" "+sents[i];i++}t=(bi>0?"… ":"")+out+(i<sents.length?" …":"")}
  return hl(t,lk.words)}
G.LINK={find,snippet,blocks,toks};
})(window);
