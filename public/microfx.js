/* Lightweight, finite microanimations. No canvas, JS frame loops, or external
   libraries. The readable value is preserved and motion can be disabled. */
(function(root){
"use strict";
function digitPairs(value,previous){
 const old=String(previous??"").match(/\d+/g)||[];let n=0,out=[];
 for(const chunk of String(value).match(/\d+|\D+/g)||[]){
  if(!/^\d+$/.test(chunk)){out.push({value:chunk,digit:false});continue}
  const before=old[n++]||"";for(let i=0;i<chunk.length;i++){
    const at=before.length-chunk.length+i,was=at>=0?before[at]:before.length?"0":String((+chunk[i]+9)%10);
    out.push({digit:true,value:chunk[i],old:was});
  }
 }
 return out;
}
function createCueGate({probability=.045,chanceInterval=90000,cooldown=480000}={}){
 let checked=-Infinity,hit=-Infinity;
 return (now=Date.now(),random=Math.random())=>{
  if(now-checked<chanceInterval||now-hit<cooldown)return false;
  checked=now;if(random>=probability)return false;hit=now;return true;
 };
}
const isHard=(q,exam)=>!exam&&Number(q?.d)===3;
if(typeof module!=="undefined"&&module.exports){module.exports={digitPairs,createCueGate,isHard};return}
const doc=root.document,reduce=matchMedia("(prefers-reduced-motion: reduce)");
let enabled=true;const values=new Map(),numRuns=new Map(),decodeRuns=new Map(),decoded=new Set();
let ring=null,ringTimer=0,observer=null,seenSpecial=new Set(),lastSpecial=new Map();
const cue=createCueGate();
const active=()=>enabled&&!reduce.matches&&!doc.hidden;
const css=`
.apfx-sr{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.apfx-counter-visual{display:inline;white-space:nowrap;font-variant-numeric:tabular-nums}
.apfx-digit{position:relative;display:inline-block;width:1ch;line-height:1.04;height:1.06em;vertical-align:-.075em;overflow:hidden;text-align:center}
.apfx-digit>span{display:block;position:absolute;inset:0;line-height:1.04;will-change:transform}
.apfx-old{animation:apfx-roll-out .36s cubic-bezier(.24,.68,.3,1) both}
.apfx-new{animation:apfx-roll-in .36s cubic-bezier(.24,.68,.3,1) both}
@keyframes apfx-roll-out{from{transform:translateY(0)}to{transform:translateY(-110%)}}
@keyframes apfx-roll-in{from{transform:translateY(110%)}to{transform:translateY(0)}}
.apfx-electric-host{position:relative}
.apfx-electric{position:absolute!important;inset:-3px!important;width:calc(100% + 6px)!important;height:calc(100% + 6px)!important;max-width:none!important;overflow:visible!important;pointer-events:none!important;z-index:4;animation:apfx-electric-life 1.05s ease-out both}
.apfx-electric path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;stroke:var(--accent-text,var(--accent,#8fe3ff))}
.apfx-electric .apfx-halo{stroke-width:3.5;opacity:.24}
.apfx-electric .apfx-wire{stroke-width:1.3;stroke-dasharray:13 4 3 6;animation:apfx-travel 1.05s linear both}
@keyframes apfx-electric-life{0%{opacity:0}20%{opacity:.88}58%{opacity:.72}100%{opacity:0}}
@keyframes apfx-travel{from{stroke-dashoffset:70}to{stroke-dashoffset:0}}
.apfx-word{display:inline-block;white-space:nowrap}
.apfx-letter{display:inline-block;position:relative;overflow:visible}
.apfx-real{display:inline-block;animation:apfx-decoded .16s ease-out both;animation-delay:var(--apfx-delay)}
.apfx-letter::after{content:attr(data-glyph);display:block;position:absolute;inset:0;color:var(--accent-text,var(--accent,#19e6d6));font-weight:600;overflow:hidden;text-align:center;animation:apfx-decoy .16s ease-out both;animation-delay:var(--apfx-delay)}
@keyframes apfx-decoded{from{opacity:0}to{opacity:1}}
@keyframes apfx-decoy{from{opacity:.68}to{opacity:0}}
@media(prefers-reduced-motion:reduce){.apfx-old,.apfx-new,.apfx-electric,.apfx-wire,.apfx-real,.apfx-letter::after{animation:none!important}.apfx-old,.apfx-electric,.apfx-letter::after{display:none!important}.apfx-new,.apfx-real{transform:none!important;opacity:1!important}}
`;
const st=doc.createElement("style");st.id="apfx-style";st.textContent=css;doc.head.appendChild(st);
const node=(tag,cls,text)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x};
function finishNum(el){const run=numRuns.get(el);if(!run)return;clearTimeout(run.timer);numRuns.delete(el);if(el.dataset.fxValue===run.value){el.textContent=run.value;delete el.dataset.fxRolling}}
function counter(el,value){
 if(!el)return;value=String(value??el.dataset.fxValue??el.textContent);
 const key=el.dataset.fxCounter||el.dataset.countdown;if(!key)return;
 const known=values.get(key);values.set(key,value);
 if(el.dataset.fxValue===value&&numRuns.has(el))return;
 if(numRuns.has(el))finishNum(el);
 el.dataset.fxValue=value;
 if(!active()||known===value||!/[0-9]/.test(value)||value.length>60){if(el.textContent!==value)el.textContent=value;return}
 const pairs=digitPairs(value,known);if(!pairs.some(p=>p.digit&&p.value!==p.old)){el.textContent=value;return}
 const readable=node("span","apfx-sr",value),visual=node("span","apfx-counter-visual");visual.setAttribute("aria-hidden","true");
 for(const p of pairs){if(!p.digit||p.old===p.value){visual.append(doc.createTextNode(p.value));continue}
  const d=node("span","apfx-digit");d.append(node("span","apfx-old",p.old),node("span","apfx-new",p.value));visual.append(d)}
 el.replaceChildren(readable,visual);el.dataset.fxRolling="true";numRuns.set(el,{value,timer:setTimeout(()=>finishNum(el),400)});
}
const visible=el=>{if(!el?.isConnected||el.disabled)return false;const b=el.getBoundingClientRect();return b.width>0&&b.height>0&&b.bottom>0&&b.top<innerHeight&&b.right>0&&b.left<innerWidth};
const noSheet=()=>!doc.querySelector(".sheet-bg,.xparty")&&["hoy","progreso","temario","plan","test"].includes(doc.querySelector("#main")?.dataset.view||"");
function stopElectric(){clearTimeout(ringTimer);if(ring){ring.svg.remove();if(ring.added)ring.el.classList.remove("apfx-electric-host");delete ring.el.dataset.fxElectricActive;ring=null}}
function electricPath(w,h){
 const r=Math.min(9,w/4,h/4),l=2,t=2,rr=w-2,b=h-2;let d=`M ${l+r} ${t}`;
 const seg=(from,to,fixed,horiz,sign)=>{
  const n=Math.max(2,Math.min(32,Math.ceil(Math.abs(to-from)/15)));for(let i=1;i<=n;i++){const a=from+(to-from)*i/n,z=i===n?0:((i%3===0?-1:1)*.8*sign);d+=horiz?` L ${a.toFixed(1)} ${(fixed+z).toFixed(1)}`:` L ${(fixed+z).toFixed(1)} ${a.toFixed(1)}`}
 };
 seg(l+r,rr-r,t,true,-1);d+=` Q ${rr} ${t} ${rr} ${t+r}`;seg(t+r,b-r,rr,false,1);d+=` Q ${rr} ${b} ${rr-r} ${b}`;
 seg(rr-r,l+r,b,true,1);d+=` Q ${l} ${b} ${l} ${b-r}`;seg(b-r,t+r,l,false,-1);return d+` Q ${l} ${t} ${l+r} ${t} Z`;
}
function pulse(el,reason="special"){
 if(!active()||!noSheet()||!visible(el)||ring)return false;
 const rect=el.getBoundingClientRect(),w=Math.ceil(rect.width+6),h=Math.ceil(rect.height+6);
 if(w<14||h<14||w>1500||h>350)return false;
 const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox",`0 0 ${w} ${h}`);svg.setAttribute("class","apfx-electric");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");
 const d=electricPath(w,h);for(const c of ["apfx-halo","apfx-wire"]){const p=doc.createElementNS(svg.namespaceURI,"path");p.setAttribute("d",d);p.setAttribute("class",c);svg.append(p)}
 const added=getComputedStyle(el).position==="static";if(added)el.classList.add("apfx-electric-host");
 el.dataset.fxElectricActive=reason;el.append(svg);ring={el,svg,added};ringTimer=setTimeout(()=>{stopElectric();watch()},1090);return true;
}
function special(el,kind,initial=false){
 if(!el||!active()||!visible(el)||!noSheet())return;
 const now=Date.now();if(initial&&seenSpecial.has(kind)||now-(lastSpecial.get(kind)||0)<20000)return;
 if(pulse(el,kind)){seenSpecial.add(kind);lastSpecial.set(kind,now)}
}
function watch(){
 if(!("IntersectionObserver" in root))return;
 observer?.disconnect();
 if(!active())return;
 const obs=new IntersectionObserver(entries=>{
   if(observer!==obs||!active()||!noSheet())return;
   const hit=entries.filter(e=>e.isIntersecting&&e.intersectionRatio>=.65&&visible(e.target));
   for(const e of hit){const k=e.target.dataset.fxElectric;if(k){special(e.target,k,true);if(seenSpecial.has(k))obs.unobserve(e.target)}}
   const useful=hit.find(e=>e.target.hasAttribute("data-fx-help"));
   if(useful&&!ring&&cue())pulse(useful.target,"help");
 },{threshold:.65});observer=obs;
 for(const el of doc.querySelectorAll("[data-fx-electric],[data-fx-help]")){
   if(el.dataset.fxElectric&&seenSpecial.has(el.dataset.fxElectric))continue;
   if(!el.disabled)observer.observe(el)
 }
}
function findText(target){
 const a=[],w=doc.createTreeWalker(target,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode())if(/\p{L}/u.test(n.data)&&!n.parentElement.closest("a,abbr,button,[data-glossary-kind],[aria-hidden=true]"))a.push(n);
 return a;
}
function finishDecode(el){
 const r=decodeRuns.get(el);if(!r)return;clearTimeout(r.timer);decodeRuns.delete(el);
 for(const {original,holder} of r.parts)if(holder.parentNode)holder.replaceWith(doc.createTextNode(original));
 delete el.dataset.fxDecrypting;
}
function decrypt(el,key){
 if(!el||!key||decoded.has(key))return false;
 decoded.add(key);if(decoded.size>500)decoded.delete(decoded.values().next().value);
 if(!active())return false;
 const texts=findText(el);const total=Math.min(100,texts.reduce((n,x)=>n+(x.data.match(/\p{L}/gu)||[]).length,0));
 if(total<4)return false;let letter=0;const parts=[],glyphs="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
 for(const tn of texts){if(letter>=total)break;
  const original=tn.data,holder=node("span","apfx-decipher"),sr=node("span","apfx-sr",original),visual=node("span","apfx-decode-visual");visual.setAttribute("aria-hidden","true");
  for(const word of original.split(/(\s+)/u)){if(!word)continue;if(/^\s+$/u.test(word)){visual.append(doc.createTextNode(word));continue}
    const part=node("span","apfx-word");for(const ch of Array.from(word)){if(letter>=total||!/\p{L}/u.test(ch)){part.append(doc.createTextNode(ch));continue}
     const l=node("span","apfx-letter");l.dataset.glyph=glyphs[(letter*7+ch.codePointAt(0))%glyphs.length];l.style.setProperty("--apfx-delay",Math.round((letter++/Math.max(1,total-1))*300)+"ms");l.append(node("span","apfx-real",ch));part.append(l)}
    visual.append(part)
  }
  holder.append(sr,visual);tn.replaceWith(holder);parts.push({original,holder})
 }
 if(!parts.length)return false;
 el.dataset.fxDecrypting="true";decodeRuns.set(el,{parts,timer:setTimeout(()=>finishDecode(el),510)});return true;
}
function scan(rootEl=doc){
 if(ring&&!ring.el.isConnected)stopElectric();
 for(const el of numRuns.keys())if(!el.isConnected)finishNum(el);
 for(const el of decodeRuns.keys())if(!el.isConnected)finishDecode(el);
 for(const el of rootEl.querySelectorAll("[data-fx-counter]"))counter(el);
 if(rootEl===doc||rootEl.id==="main")watch();
}
function stop(){stopElectric();for(const el of Array.from(numRuns.keys()))finishNum(el);for(const el of Array.from(decodeRuns.keys()))finishDecode(el);observer?.disconnect()}
function setEnabled(v){const next=v!==false;if(enabled===next)return;enabled=next;if(!enabled)stop();else watch()}
reduce.addEventListener?.("change",()=>{if(reduce.matches)stop();else watch()});
doc.addEventListener("visibilitychange",()=>{if(doc.hidden)stop();else watch()});
doc.addEventListener("pointerdown",e=>{const el=e.target.closest?.(".qtext");if(el)finishDecode(el)},true);
doc.addEventListener("focusin",e=>{const el=e.target.closest?.(".qtext");if(el)finishDecode(el)},true);
doc.addEventListener("click",e=>{const el=e.target.closest?.("[data-fx-electric]");if(el)special(el,el.dataset.fxElectric)},true);
root.AP27FX={counter,scan,decrypt,pulse,setEnabled,stop,finishDecode};
})(typeof window==="undefined"?globalThis:window);
