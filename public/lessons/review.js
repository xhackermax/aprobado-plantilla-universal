/* A reference is a stable question-ID anchor within the assigned topic.
   Question explanations remain in the versioned bank; this builds the lesson
   study cards from that same reviewed source, not a second inconsistent key. */
(function(G){
  let byId=new Map(), byTopic=new Map(), contextCache=new Map();
  const key=(sid,tid)=>sid+':'+tid;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  function tokens(s){return new Set((G.LINK?.toks(s)||norm(s).match(/[a-z0-9]{4,}/g)||[]).filter(x=>!/^\d+$/.test(x)))}
  function overlap(a,b){if(!a.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return n/a.size}
  // The exam bank now uses compact equally plausible option lengths. Retain
  // the more complete, reviewed teaching resolution already narrated in r14.
  // This is lesson-only: scoring and exam options continue using q.o[q.a].
  const LESSON_RESOLUTION=Object.freeze({});
  function answer(q){
    if(Object.hasOwn(LESSON_RESOLUTION,q.id))return LESSON_RESOLUTION[q.id];
    const val=q.o?.[q.a]||'',s=norm(val);
    if(/^ambas(?:\s+(?:son|anteriores))?$/.test(s)&&q.a>=2)return q.o.slice(0,2).join(' · ');
    if(/^todas(?:\s+(?:son\s+)?(?:las\s+)?(?:anteriores\s+)?(?:son\s+)?(?:correctas|ciertas|caracteristicas))?$/.test(s)&&q.a>0)return q.o.slice(0,q.a).join(' · ');
    if(/^(?:solo\s+)?[a-g](?:\s*[,;+]\s*|\s+[ye]\s+)[a-g](?:[\s,;+yea-g])*(?:\s+(?:son\s+)?(?:ciertas|correctas))?$/.test(s)){
      const letters=s.replace(/^(?:solo\s+)/,'').replace(/\s+(?:son\s+)?(?:ciertas|correctas)$/,'').match(/\b[a-g]\b/g)||[];
      const ids=[...new Set(letters.filter(x=>x!=='e'||letters.length===1||!s.includes(' e ')).map(x=>x.charCodeAt(0)-97))].filter(i=>i>=0&&i<q.o.length&&i!==q.a);
      if(ids.length>=2)return ids.map(i=>q.o[i]).join(' · ');
    }
    return val;
  }
  function evidence(q){
    const dates=s=>String(s||'').match(/(?:19|20)\d{2}(?:[-–]\d{2,4})?/g)||[];
    const fmt=v=>G.EXAM_BADGE?.label(v)||v.join(', ');
    if(q.examSources?.length)return {kind:'exam',label:'Exámenes anteriores: '+q.examSources.join(', '),badge:fmt(q.examSources)};
    if(q.rn&&/ex[aá]men/i.test(q.rn)&&q.rep>=1)return {kind:'exam',label:q.rn,badge:dates(q.rn).length?fmt(dates(q.rn)):'Examen · año no indicado'};
    if(q.exam===1&&q.src&&/ex[aá]men/i.test(q.src))return {kind:'exam',label:q.src,badge:dates(q.src).length?fmt(dates(q.src).slice(0,1)):'Examen · año no indicado'};
    if(q.hot===2)return {kind:'class',label:'Pregunta destacada en clase/seminario: '+(q.src||'curso 2026'),badge:'Clase/seminario'+(dates(q.src).length?' '+dates(q.src)[0]:' · año no indicado')};
    return null;
  }
  function sectionFor(q,L,lk){
    // Use only sections of the assigned lesson. These are editorial groupings,
    // not proof of a reference: the actual rationale has its own stable anchor.
    if(L.secs.length===1)return 0;
    const k=tokens(q.q),e=tokens(q.e),a=tokens(answer(q));
    const pool=L.secs.map(s=>({h:tokens(s.h),b:tokens(s.h+' '+s.html.replace(/<[^>]*>/g,' '))}));
    const df=new Map();for(const s of pool)for(const w of s.b)df.set(w,(df.get(w)||0)+1);
    const score=(set,s,f)=>[...set].reduce((n,w)=>n+(s.has(w)?f*Math.log(1+pool.length/(df.get(w)||1)):0),0);
    const rank=pool.map((s,i)=>({i,score:score(k,s.h,3)+score(e,s.h,2)+score(a,s.h,1)+score(k,s.b,1.3)+score(e,s.b,1.5)+score(a,s.b,.65)+(lk?.si===i?2:0),shared:[...new Set([...k,...e])].filter(w=>s.b.has(w)).length})).sort((a,b)=>b.score-a.score);
    const top=rank[0];return top&&top.shared>=2&&top.score>=5&&top.score>=rank[1].score+1.3?top.i:-1;
  }
  function build(Q,LEC,notes=[],development=[]){
    byId=new Map();byTopic=new Map();contextCache=new Map();
    for(const [sid,L] of Object.entries(LEC||{}))for(const tid of Object.keys(L))byTopic.set(key(sid,tid),{groups:new Map(),notes:[],development:[],lesson:L[tid]});
    for(const d of development){const t=byTopic.get(key(d.sid,d.tid));if(t&&Number.isInteger(d.si)&&LEC[d.sid][d.tid].secs?.[d.si]&&d.body?.trim())t.development.push(d)}
    for(const n of notes){const t=byTopic.get(key(n.sid,n.tid));if(t&&Number.isInteger(n.si)&&LEC[n.sid][n.tid].secs?.[n.si])t.notes.push(n)}
    for(const [sid,qs] of Object.entries(Q||{}))for(const q of qs){
      const L=LEC[sid]?.[q.t],t=byTopic.get(key(sid,q.t));if(!L||!t||!q.e?.trim())continue;
      const a=answer(q),e=q.e,src=evidence(q);
      // A fuzzy match is used ONLY to group a separately complete, exact card
      // next to an existing section; never to select a target at click time.
      const lk=G.LINK?.find(q);
      const si=Number.isInteger(q.reviewSection)&&L.secs[q.reviewSection]?q.reviewSection:sectionFor(q,L,lk&&lk.tid===q.t?lk:null);
      const item={id:q.id,sid,tid:q.t,si,h:si>=0?L.secs[si].h:'Otros conceptos del tema',q:q.q,a,e,src:src?.label||q.src||'',kind:src?.kind||'practice',badge:src?.badge||'',negative:/\b(?:fals[ao]|incorrect[ao]|excepto|no es|no corresponde|no caracteriza|no indica|no forma parte)\b/i.test(q.q)};
      if(byId.has(q.id))throw Error('Pregunta duplicada: '+q.id);
      byId.set(q.id,item);
      // Additional exam-image applications refer to already narrated canonical
      // paragraphs. Do not duplicate them as new narration or alter audio offsets.
      if(q.visualReviewed)continue;
      if(!t.groups.has(si))t.groups.set(si,[]);
      t.groups.get(si).push(item);
    }
    for(const t of byTopic.values())for(const g of t.groups.values())g.sort((a,b)=>(b.kind!=='practice')-(a.kind!=='practice'));
    return byId.size;
  }
  function meta(label){return G.EXAM_BADGE?.badge(label)||'<span class="exhot-meta" data-exam-label="'+esc(label)+'" role="note" aria-label="'+esc(label)+'"></span>'}
  function group(sid,tid,si,reveal=true){
    const t=byTopic.get(key(sid,tid)),g=t?.groups.get(si)||[],ns=t?.notes.filter(n=>n.si===si)||[];
    const nhtml=ns.map(n=>{
      const highlight=n.kind==="subrayado",support=n.kind==="apoyo",red=reveal&&!support;
      const title=highlight?"📌 Texto importante de los apuntes":support?"Ampliación contrastada":"📌 Marcado para examen en los apuntes";
      const label=highlight?"Apuntes · año de examen no indicado":'Apuntes · año de examen no indicado';
      const link=reveal&&n.referenceUrl&&/^https:\/\//.test(n.referenceUrl)?'<a class="small" href="'+esc(n.referenceUrl)+'" target="_blank" rel="noopener noreferrer">Fuente vigente</a>':'';
      return '<aside class="review-note'+(red?'':' neutral')+'"'+(n.key?' id="note-'+esc(n.key)+'" data-source-note="'+esc(n.key)+'"':'')+'><div class="small muted">'+(reveal?esc(title)+' · ':'')+'<span data-narration-part="notehead-'+n.si+'-'+esc(encodeURIComponent(n.head))+'">'+esc(n.head)+'</span></div><p data-highlight-part="note-'+n.si+'-'+esc(encodeURIComponent(n.head))+'"'+' data-narration-part="note-'+n.si+'-'+esc(encodeURIComponent(n.head))+'"'+(red?' class="exhot" title="'+esc(n.source)+'" data-n="1"':'')+'>'+esc(n.body)+'</p>'+(reveal?(red?meta(label):'')+'<div class="small muted">'+esc(n.source)+'</div>'+link:'')+'</aside>';
    }).join('');
    const developed=(t?.development||[]).filter(d=>d.si===si).map(d=>'<div class="lesson-development"><h4 data-narration-part="devhead-'+d.si+'-'+esc(encodeURIComponent(d.head))+'">'+esc(d.head)+'</h4><p data-highlight-part="dev-'+d.si+'-'+esc(encodeURIComponent(d.head))+'"'+' data-narration-part="dev-'+d.si+'-'+esc(encodeURIComponent(d.head))+'"'+'>'+esc(d.body)+'</p></div>').join('');
    if(!g.length)return developed+nhtml;
    const hot=reveal?g.filter(x=>x.kind!=='practice').length:0;
    return developed+nhtml+'<section class="study-development" data-review-group><h4 class="study-development-title" data-narration-part="group-'+si+'">'+(si<0?'Otros conceptos del tema':'Conceptos y aplicaciones')+'</h4>'+g.map(x=>{
      const red=reveal&&x.kind!=='practice',lab=x.kind==='exam'?'Examen anterior':x.kind==='class'?'Pregunta de clase':'Práctica del temario';
      // Make the teaching text part of the reading, not a closed bank of quiz cards.
      // Keep context for short or referential explanations and allow it on demand
      // for others. A false-option question must never assert the false alternative.
      const needsContext=x.e.trim().split(/\s+/).length<18||/^(?:es |son |se |no |si |porque |este |esta |la clave |la anterior |nunca |siempre )/i.test(x.e);
      const context='<div class="study-context" data-highlight-part="context-'+esc(x.id)+'" data-narration-part="context-'+esc(x.id)+'"><span>'+esc(x.q)+'</span><br><b>'+(x.negative?'Opción que se descarta o señala en el ejercicio: ':'Resolución del ejercicio: ')+'</b>'+esc(x.a)+'</div>';
      return '<article class="study-paragraph" id="rev-'+esc(x.id)+'" data-review-id="'+esc(x.id)+'"><p data-highlight-part="review-'+esc(x.id)+'" data-narration-part="review-'+esc(x.id)+'" class="'+(red?'exhot':'review-explanation')+'" '+(red?' title="'+esc(x.src)+'" data-n="1"':'')+'>'+esc(x.e)+'</p>'+(red?meta(x.badge||'Examen · año no indicado'):'')+(needsContext?context:'<details class="study-example"><summary>Ejemplo relacionado</summary>'+context+'</details>')+(reveal&&red?'<small class="muted">'+esc(lab+(x.src?' · '+x.src:''))+'</small>':'')+'</article>';
    }).join('')+'</section>';
  }
  // Context is a real excerpt of the assigned lesson (or a distinct reviewed
  // teaching paragraph in that lesson), not the answer explanation repeated.
  const CT_STOP=new Set("pacien person pregunt respue ejempl enferm princi defini caract necesa situa medica casos tratam técni import diagno consid existe inclui valora señala molar di ente diente tempor perman primer lesion present corret".split(" "));
  const ctTokens=text=>new Set([...tokens(text)].filter(x=>!CT_STOP.has(x)&&x.length>=4));
  function ctPlain(text){
    const t=document.createElement("template");t.innerHTML=String(text||"");
    return (t.content.textContent||"").replace(/\s+/g," ").trim();
  }
  function contextPool(t){
    if(t.contextPool)return t.contextPool;
    const pool=[];
    function add(si,h,text,kind,id){
      text=ctPlain(text);if(text.length<48)return;
      const tk=ctTokens(text);if(tk.size<5)return;
      const heading=ctPlain(h);
      pool.push({si,h:heading,text,tk,kind,id});
      if(text.length>285){for(const sentence of text.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÜÑ¿¡])/)){
        if(sentence.length<48||sentence===text)continue;
        const st=ctTokens(sentence);if(st.size>=5)pool.push({si,h:heading,text:sentence,tk:st,kind,id});
      }}
    }
    t.lesson.secs.forEach((s,si)=>{for(const text of G.LINK?.blocks(s.html)||[s.html])add(si,s.h,text,"lesson",null)});
    for(const d of t.development)add(d.si,t.lesson.secs[d.si].h,d.body,"development",null);
    for(const n of t.notes)add(n.si,t.lesson.secs[n.si].h,n.body,"notes",null);
    const df=new Map();for(const x of pool)for(const w of x.tk)df.set(w,(df.get(w)||0)+1);
    // Peer explanatory paragraphs are only a last resort, and never a second
    // copy of the same question or a context-dependent answer fragment.
    const extra=[];
    for(const [si,g] of t.groups)for(const x of g){
      if(x.e.trim().split(/\s+/).length<10||/^(?:es |son |se |no |si |porque |este |esta |la clave |la anterior |nunca |siempre |correct[ao] |fals[ao] )/i.test(x.e))continue;
      let text=x.e.trim(),tk=ctTokens(text);if(tk.size<5)continue;
      extra.push({si,h:x.h,text,tk,kind:"review",id:x.id});
    }
    return t.contextPool={pool,extra,df};
  }
  // Editorial source anchors for cases where a lexical match would miss
  // a genuinely complementary passage. Every anchor is an exact substring
  // of a published topic paragraph; failure to locate it yields no excerpt.
  const CT_EDITORIAL={};
  const CT_PEERS={};
  function editorialContext(q){
    const peer=byId.get(CT_PEERS[q.id]);
    if(peer&&peer.sid===q.sid&&peer.tid===q.t&&norm(peer.e)!==norm(q.e))return {text:peer.e,si:peer.si,h:peer.h,id:peer.id,kind:"review",sid:q.sid,tid:q.t};

    const ed=CT_EDITORIAL[q.id];if(!ed)return null;
    const [tid,si,phrase]=ed,related=tid!==q.t;
    if(related)return null;
    const t=byTopic.get(key(q.sid,tid));if(!t)return null;
    const {pool}=contextPool(t);
    const matches=pool.filter(x=>x.si===si&&norm(x.text).includes(norm(phrase)));
    // Keep an intact, source-derived paragraph; prefer the shortest relevant
    // excerpt where the source paragraph was broken at sentence boundaries.
    matches.sort((a,b)=>a.text.length-b.text.length);
    const qnorm=norm(q.e).replace(/[^a-z0-9]+/g," ").trim();
    const best=matches.find(x=>{const b=norm(x.text).replace(/[^a-z0-9]+/g," ").trim();return b!==qnorm&&!(qnorm.includes(b)&&b.length<qnorm.length+10)});
    return best?{text:best.text,si,h:best.h,id:null,kind:best.kind,sid:q.sid,tid,related}:null;
  }
  function contextFor(q){
    if(contextCache.has(q.id))return contextCache.get(q.id);
    const t=byTopic.get(key(q.sid,q.t)),r=byId.get(q.id);
    if(!t||!r||!q.e){contextCache.set(q.id,null);return null}
    // Explicitly reviewed origin: same-topic teaching note, not a copy of the rationale.
    if(q.contextRef){const n=t.notes.find(x=>x.key===q.contextRef);if(n&&n.body&&n.tid===q.t&&n.sid===q.sid&&norm(n.body)!==norm(q.e)){
      const v={text:n.body,si:n.si,h:n.head,id:null,noteKey:n.key,kind:n.kind,sid:q.sid,tid:q.t};contextCache.set(q.id,v);return v;
    }}
    if(q.visualReviewed&&q.contextPhrase){
      const {pool}=contextPool(t),m=pool.find(x=>x.si===q.reviewSection&&x.kind==="lesson"&&norm(x.text).includes(norm(q.contextPhrase)));
      if(m){const v={text:m.text,si:m.si,h:m.h,id:null,kind:"lesson",sid:q.sid,tid:q.t};contextCache.set(q.id,v);return v}
    }
    const manual=editorialContext(q);if(manual){contextCache.set(q.id,manual);return manual}

    const {pool,extra,df}=contextPool(t),stem=ctTokens(q.q),ans=ctTokens(answer(q)),why=ctTokens(q.e);
    const terms=new Set([...stem,...ans,...why]),rationale=new Set([...stem,...why]);
    const stemList=G.LINK?.toks(q.q)||[],pairs=new Set(stemList.slice(1).map((w,i)=>stemList[i]+" "+w).filter(p=>p.split(" ").some(w=>stem.has(w))));
    const qnorm=norm(q.e).replace(/[^a-z0-9]+/g," ").trim();
    const idf=w=>Math.log(1+Math.max(1,pool.length)/(df.get(w)||.7));
    const evaluate=x=>{
      if(x.id===q.id||/^Este bloque reúne|^Haz estas preguntas|^Si fallas una/i.test(x.text))return null;
      const body=norm(x.text).replace(/[^a-z0-9]+/g," ").trim();
      if(body===qnorm||body.length<qnorm.length+10&&qnorm.includes(body)||body.includes(qnorm)&&body.length<qnorm.length+55)return null;
      const shared=[...terms].filter(w=>x.tk.has(w)),strong=shared.filter(w=>stem.has(w)||why.has(w)),novel=[...x.tk].filter(w=>!rationale.has(w));
      if(novel.length<3||novel.length/x.tk.size<.29)return null;
      const unexplained=[...x.tk].filter(w=>!why.has(w));if(x.tk.size<12&&unexplained.length<4||x.tk.size>5&&unexplained.length/x.tk.size<.36)return null;
      const rare=strong.some(w=>w.length>=5&&(df.get(w)||0)<=Math.max(3,pool.length*.10));
      const bt=G.LINK?.toks(x.text)||[],phrase=bt.slice(1).some((w,i)=>pairs.has(bt[i]+" "+w));
      const stemHit=shared.some(w=>stem.has(w)),requiredStem=[...stem].some(w=>df.has(w)&&(df.get(w)||0)<=Math.max(3,pool.length*.20));
      if(requiredStem&&!stemHit&&!phrase)return null;
      // Require meaningful linking concepts. A single specific stem is
      // acceptable for canonical source text (e.g. petequias), never for peers.
      if(x.kind==="review"){
        if(shared.length<3||strong.length<2||!rare)return null;
      }else if(!strong.length||shared.length<2&&!rare)return null;
      let score=shared.reduce((n,w)=>n+idf(w)*(stem.has(w)?2:why.has(w)?1.8:1.15),0)/Math.pow(1+x.tk.size,.21);
      if(x.si===r.si&&r.si>=0)score+=.3;
      if(phrase)score+=2;
      if(x.text.length>285)score-=.35;
      if(x.kind==="development")score+=.45;
      // Avoid low-confidence matches of one broad concept or a generic answer.
      if(score<(x.kind==="review"?4.8:2.6))return null;
      return {...x,score};
    };
    const rank=list=>list.map(evaluate).filter(Boolean).sort((a,b)=>b.score-a.score);
    const best=rank(pool)[0]||rank(extra)[0];
    const value=best?{text:best.text,si:best.si,h:best.h,id:best.id,kind:best.kind,sid:q.sid,tid:q.t}:null;
    contextCache.set(q.id,value);return value;
  }
  function summary(sid,tid){const t=byTopic.get(key(sid,tid));if(!t)return {count:0,hot:0,notes:0};const arr=[...t.groups.values()].flat();return {count:arr.length,hot:arr.filter(x=>x.kind!=='practice').length,notes:t.notes.length};}
  G.REVIEW={build,group,summary,context:contextFor,find:id=>byId.get(id)||null,answer,evidence};
})(window);
