/* Lightweight pairing/import page; no study bank or media is loaded. */
(function(){
"use strict";
const $=s=>document.querySelector(s),S=window.AP27Sync,LOCAL="study-template-v1";
let state={cfg:{levels:{},extra:[],skip:[]},stats:{},days:{}},storageError=false,busy=false;
try{const x=JSON.parse(localStorage.getItem(LOCAL)||"null");if(x)state=S.snapshot(x)}catch(_){}
function notice(text,error=false){const n=$("#notice");n.textContent=text;n.classList.toggle("error",error)}
function save(next){state=S.snapshot(next);try{localStorage.setItem(LOCAL,JSON.stringify(state));storageError=false}catch(_){storageError=true;notice("No hay espacio en el almacenamiento local. No borres tus datos; conserva la copia y vuelve a intentarlo.",true)}}
function syncStatus(info){
 const t=$("#status"),kind=info.kind;t.dataset.kind=kind;t.textContent=({local:"Solo en este dispositivo",syncing:"Sincronizando…",pending:"Pendiente de sincronizar",ok:"Sincronizado",offline:"Sin conexión · progreso conservado aquí",storage:"Almacenamiento local lleno",capacity:"Sin espacio de sincronización",revoked:"Vínculo revocado",error:"No se pudo leer el vínculo",data:"No se pudo descifrar o combinar la copia",server:"El servidor no pudo sincronizar",origin:"Dirección distinta · abre la dirección oficial de esta instalación",incompatible:"Navegador incompatible · actualiza la aplicación"})[kind]||"Sincronización privada";
 if(info.linked){if(info.tag)t.textContent+=" · Vínculo "+info.tag;if(Number.isInteger(info.rev))t.textContent+=" · rev. "+info.rev}
 if(storageError)t.textContent="Almacenamiento local lleno · conserva tu copia";
 $("#syncNow").disabled=!info.linked||kind==="revoked";
 $("#showQR").disabled=busy||kind==="revoked";$("#showQR").textContent=info.linked?"Mostrar QR privado":"Crear vínculo y mostrar QR";
 if(!info.linked||kind==="revoked")hideQR();
}
const ctrl=S.controller({get:()=>state,apply:save,status:syncStatus});
if(window.STUDY_CONFIG.syncEndpoint)ctrl.restore();else{$("#pairingSection").hidden=true;$("#syncNow").hidden=true;$("#status").textContent="Solo en este dispositivo · sincronización sin configurar"}
function hideQR(){const c=$("#qrCanvas");c.width=1;c.height=1;$("#qrPanel").hidden=true;}
function setBusy(next){busy=next;$("#showQR").disabled=next||ctrl.blocked;$("#connect").disabled=next;$("#backupFile").disabled=next}
function qrDraw(link){
 const q=qrcode(0,"M");q.addData(link,"Byte");q.make();const size=q.getModuleCount(),pad=4,scale=7,c=$("#qrCanvas");c.width=c.height=(size+pad*2)*scale;
 const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#111";for(let r=0;r<size;r++)for(let col=0;col<size;col++)if(q.isDark(r,col))ctx.fillRect((col+pad)*scale,(r+pad)*scale,scale,scale);
 $("#qrPanel").hidden=false;
}
async function waitSynced(){
 // The first export and this page can both have queued the initial upload.
 await ctrl.run();for(let i=0;i<15&&ctrl.info.kind==="syncing";i++)await new Promise(r=>setTimeout(r,200));
 if(ctrl.info.kind!=="ok"||storageError){await ctrl.run();if(ctrl.info.kind!=="ok"||storageError)throw Error("La copia no está sincronizada todavía")}
}
$("#showQR").addEventListener("click",async()=>{
 if(busy)return;setBusy(true);hideQR();notice("Preparando el vínculo…");
 try{ctrl.enable();await waitSynced();qrDraw(ctrl.privateLink());notice("Escanea el QR con la cámara del otro dispositivo.")}
 catch(_){notice("No se pudo confirmar la sincronización. Comprueba internet y vuelve a pulsar Mostrar QR.",true)}
 finally{setBusy(false)}
});
$("#copyLink").addEventListener("click",async()=>{try{const link=ctrl.privateLink();await navigator.clipboard.writeText(link);notice("Enlace privado copiado. Pégalo únicamente en tu otro dispositivo.")}catch(_){notice("El navegador no permite copiar el enlace. Puedes escanear el QR.",true)}});
$("#hideQR").addEventListener("click",hideQR);
$("#connect").addEventListener("click",async()=>{
 if(busy)return;const input=$("#pasteLink"),link=input.value.trim();if(!link){notice("Pega el enlace privado de tu otro dispositivo.",true);return}
 try{S.parseLink(link)}catch(_){notice("Ese enlace no es un vínculo de Aprobado · Plantilla.",true);return}
 if(ctrl.linked&&!ctrl.sameLink({link})&&!confirm("El vínculo pertenece a otro progreso. ¿Combinar ambos sin borrar lo estudiado?"))return;
 setBusy(true);hideQR();
 try{await ctrl.openLink(link);input.value="";await waitSynced();notice("Dispositivo vinculado y sincronizado. El progreso se actualizará automáticamente.")}
 catch(_){notice(ctrl.linked&&ctrl.sameLink({link})?"Vínculo guardado, pero no se ha confirmado la sincronización. Consulta el estado y vuelve a pulsar Sincronizar ahora.":"No se pudo abrir el vínculo. Comprueba la conexión o carga la copia original.",true)}
 finally{setBusy(false)}
});
async function readFile(file){if(!file||file.size>5_000_000)throw Error("Archivo demasiado grande");try{return await file.text()}catch(_){return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsText(file)})}}
$("#backupFile").addEventListener("change",async e=>{
 const file=e.target.files?.[0];e.target.value="";if(!file||busy)return;setBusy(true);hideQR();notice("Leyendo la copia…");
 try{const o=JSON.parse(await readFile(file));if(o?.app!=="study-template-v1")throw Error("Copia inválida");
  if(o.sync){if(!window.STUDY_CONFIG.syncEndpoint)throw Error("Sincronización sin configurar");if(ctrl.linked&&!ctrl.sameLink(o.sync)&&!confirm("Es otro vínculo. ¿Combinar el progreso de ambos dispositivos?")){notice("Importación cancelada.");return}await ctrl.importLink(o.sync)}
  else{if(!o.stats)throw Error("Copia inválida");save(S.legacyMerge(state,o));ctrl.absorb(state)}
  if(ctrl.linked){try{await waitSynced();if(!storageError)notice("Copia cargada y sincronizada. Tu progreso se conserva; ya puedes continuar estudiando.")}catch(_){if(!storageError)notice("Copia cargada en este dispositivo, pero falta confirmar la sincronización. Consulta el estado y pulsa Sincronizar ahora.",true)}}
  else if(!storageError)notice("Copia local cargada. Ya puedes continuar estudiando.")
 }catch(e){notice(e?.syncKind==="mergeOffline"?e.message:e?.name==="NotReadableError"?"Android no pudo leer el archivo. Prueba el QR, sin selector de archivos.":"No se pudo cargar la copia. Tus datos anteriores se conservan.",true)}
 finally{setBusy(false)}
});
$("#syncNow").addEventListener("click",()=>ctrl.run());
if(location.hash==="#qr"){history.replaceState(null,"",location.pathname);$("#showQR").focus({preventScroll:true})}
window.addEventListener("pagehide",hideQR);
})();
