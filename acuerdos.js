/* Acuerdos con los locales: lo charlado con cada propietario, la fecha acordada y su seguimiento.
   Se carga después del código de admin.html y usa sus ayudas (_sb, modal, toast, render, money, escapeHTML).
   Los datos están cerrados: se leen y escriben solo con las funciones ac_* y la llave que recibe cada equipo al entrar con usuario y PIN (ver sql/acuerdos.sql y sql/acuerdos-2-entrada.sql). */
const AC={st:'',d:null,vista:'pend',q:''};
const AC_VAPID='BOAGNXh39542q19k8wIvx_jETHpHlNT8eo96zKW9wqsIdIvkNanow0cpXsV3m4DNVbUS95nFP-ftSew7W_NJjG0';
const _acK=()=>'encargado_acuerdos_'+((state.user&&state.user.id)||'');
let _acMem={};
function _acTok(v){ const k=_acK(); try{ if(v===null)localStorage.removeItem(k); else if(v!==undefined)localStorage.setItem(k,v); else return localStorage.getItem(k)||_acMem[k]||''; }catch(e){ if(v===undefined)return _acMem[k]||''; } _acMem[k]=v||''; return v||''; }
async function _acRpc(fn,p){
  try{ const {data,error}=await _sb.rpc(fn,Object.assign({p_token:_acTok()},p||{})); if(error)return{ok:false,error:(error.code==='PGRST202'||/could not find the function/i.test(error.message||''))?'sin_instalar':'red'}; return data||{ok:false,error:'red'}; }
  catch(e){ return{ok:false,error:'red'}; }
}
const _acErr={sin_instalar:'Esta sección todavía no está activada.',red:'No se pudo conectar. Probá de nuevo.',equipo:'Se cerró la entrada de este equipo. Recargá la página.',texto:'Escribí qué se habló.',asunto:'Completá qué le recordamos al propietario.',fecha:'Revisá la fecha acordada.',misma:'Es la misma fecha que ya tenía.',local:'Elegí el local.',cerrado:'Ese acuerdo ya está cerrado.',permiso:'Eso lo hace el administrador.'};
const _acFalla=r=>toast(_acErr[r&&r.error]||'No se pudo guardar. Probá de nuevo.','co');

// El equipo entra solo, con el usuario y PIN de la sesión. La base controla el PIN y devuelve una llave para este equipo.
async function _acEntrar(){
  const u=CONFIG.USERS[state.user.id], ua=navigator.userAgent;
  const eq=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Celular Android':/Mac/.test(ua)?'Compu Mac':/Windows/.test(ua)?'Compu Windows':'Otro equipo';
  const r=await _acRpc('ac_entrar',{p_token:undefined,p_usuario:state.user.id,p_pin:(u&&u.pin)||'',p_equipo:eq});
  if(r.ok)_acTok(r.token); return r;
}
let _acCarga=null;
function acCargar(){ return _acCarga||(_acCarga=_acTraer().finally(()=>{_acCarga=null;})); }
async function _acTraer(){
  if(!state.user)return;
  let r=_acTok()?await _acRpc('ac_lista'):{error:'equipo'};
  if(r.error==='equipo'||r.error==='pendiente'){ _acTok(null); r=await _acEntrar(); if(r.ok)r=await _acRpc('ac_lista'); }
  if(r.ok){ AC.d=r; AC.st='ok'; }
  else { AC.d=null; AC.st=r.error==='sin_instalar'?'no':r.error==='pin'||r.error==='espera'?r.error:'red'; }
}

/* ===== Fechas y estado ===== */
const _acP=iso=>{const p=String(iso).split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);};
const _acIso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const _acHoy=()=>(AC.d&&AC.d.hoy)||_acIso(new Date());
const _acMas=n=>{const d=_acP(_acHoy());d.setDate(d.getDate()+n);return _acIso(d);};
const _acF=iso=>{const d=_acP(iso);return ['dom','lun','mar','mié','jue','vie','sáb'][d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1);};
const _acFL=iso=>{const d=_acP(iso);return ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d.getDay()]+' '+d.getDate()+' de '+['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][d.getMonth()];};
const _acCu=ts=>{try{return new Date(ts).toLocaleDateString('es-AR',{day:'numeric',month:'numeric',timeZone:'America/Argentina/Cordoba'});}catch(e){return '';}};
const _acNom=a=>String(a.titular||'').replace(/^\d+\s*-\s*/,'').trim()||('Local '+a.local);
const _acE=s=>escapeHTML(String(s==null?'':s)).replace(/"/g,'&quot;');
function _acPago(a){ const p=Number(a.pago&&a.pago.pagado)||0, m=Number(a.monto)||0; return {p,m,ok:m>0&&p>=m}; }
function _acNivel(a){ if(a.estado!=='pendiente'||!a.fecha)return 'n'; if(a.tipo==='pago'&&_acPago(a).ok)return 'v'; if(a.dias<0)return 'r'; const c=(AC.d&&AC.d.config&&AC.d.config.dias_antes)??2; return a.dias<=c?'a':'n'; }
function _acCuando(a){ const d=a.dias; return d<-1?`venció hace ${-d} días`:d===-1?'venció ayer':d===0?'es hoy':d===1?'es mañana':`faltan ${d} días`; }
function _acPagoTxt(a){
  if(a.tipo!=='pago'||a.estado!=='pendiente')return '';
  const {p,m,ok}=_acPago(a); const u=a.pago&&a.pago.ultimo?` (último, ${_acF(a.pago.ultimo)})`:'';
  if(ok)return `<div class="ac-pg ok">✓ Ya figuran cargados ${money(p)}${u}</div>`;
  if(p>0)return `<div class="ac-pg me">Figuran cargados ${money(p)}${m?' de '+money(m):''}${u}</div>`;
  return `<div class="ac-pg no">Sin pagos cargados desde la charla</div>`;
}
// Qué pasa con el aviso al propietario
function _acAv(a){
  if(a.estado!=='pendiente'||!a.fecha)return null; const c=AC.d.config, wa=(a.hist||[]).filter(h=>h.accion==='mensaje'||h.accion==='reprogramado').pop();
  if(a.tipo==='pago'&&_acPago(a).ok)return null;
  if(wa&&wa.accion==='mensaje')return {t:'✓ Se le escribió por WhatsApp el '+_acCu(wa.cuando),ok:1};
  const av=a.avisos||[], lle=av.filter(x=>x.equipos>0).pop();
  if(lle)return {t:'✓ Se le avisó al propietario el '+_acCu(lle.cuando)+(a.dias===1&&a.avisar&&a.avisable&&c.mensaje_propietario?', y mañana otra vez':''),ok:1};
  if(!a.avisar)return {t:'Sin aviso al propietario'};
  if(!a.avisable)return {t:'No se le avisa: cambió el inquilino del local'};
  if(!c.mensaje_propietario)return {t:'Los avisos a propietarios están apagados'};
  if(!a.con_avisos||av.length)return a.dias<=c.dias_antes?{t:'No tiene los avisos de Mi Local: mandale el WhatsApp',wa:1}:{t:'No tiene los avisos de Mi Local: hay que escribirle por WhatsApp'};
  if(a.dias<0)return {t:'Ya pasó la fecha: no le salió el aviso',wa:1};
  if(a.dias<=1)return {t:a.dias===1?'Al propietario le avisamos mañana, el mismo día':'Hoy no le salió el aviso',wa:a.dias===0?1:0};
  const d=_acP(a.fecha); d.setDate(d.getDate()-1);
  return {t:'Al propietario le avisamos el '+_acF(_acIso(d))+' y el '+_acF(a.fecha)};
}
const _acPend=()=>((AC.d&&AC.d.acuerdos)||[]).filter(a=>a.estado==='pendiente'&&a.fecha).sort((x,y)=>x.fecha<y.fecha?-1:x.fecha>y.fecha?1:0);
const _acDe=id=>((AC.d&&AC.d.acuerdos)||[]).find(a=>a.id===id);

/* ===== Tarjeta ===== */
function acCard(a,sinLocal){
  const n=_acNivel(a), av=_acAv(a), msg=a.mensaje&&av&&(av.wa||a.dias<0);
  const d=a.fecha?_acP(a.fecha):null;
  const repro=(a.hist||[]).filter(h=>h.accion==='reprogramado').length, notas=(a.hist||[]).filter(h=>h.accion==='nota').length;
  return `<div class="ac-c ${n} ${a.estado}">
    <div class="ac-top" onclick="acVer('${a.id}')">
      ${d?`<div class="ac-f"><b>${d.getDate()}</b><span>${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getMonth()]}</span></div>`:'<div class="ac-f"><b style="font-size:19px">📝</b></div>'}
      <div class="ac-b">
        <div class="ac-n">${sinLocal?(a.tipo==='pago'?'Pago'+(a.monto?' de '+money(a.monto):''):a.tipo==='otro'?'Acuerdo':'Anotación'):_acE(_acNom(a))}<small>${sinLocal?'':' Local '+a.local}</small></div>
        <div class="ac-w">${a.estado==='cumplido'?`✓ Cumplido el ${_acCu(a.cerrado_en)}`:a.estado==='cancelado'?`No va más, ${_acCu(a.cerrado_en)}`:a.fecha?`${_acF(a.fecha)}, <b>${_acCuando(a)}</b>${!sinLocal&&a.tipo==='pago'&&a.monto?' · '+money(a.monto):''}`:'Charla del '+_acF(a.charla)}${repro?` · reprogramado ${repro===1?'una vez':repro+' veces'}`:''}</div>
        <div class="ac-h">${_acE(a.hablado)}</div>
        ${a.interno?`<div class="ac-h ac-int">🔒 ${_acE(a.interno)}</div>`:''}
        <div class="ac-w ac-ve">${a.compartido?'👁 El local ve el resumen':'🔒 Solo lo ven ustedes'}</div>
        ${notas?`<div class="ac-w">+ ${notas} ${notas===1?'nota':'notas'}</div>`:''}
        ${_acPagoTxt(a)}
        ${av?`<div class="ac-w" style="margin-top:4px${av.ok?';color:#047857':''}">${av.t}</div>`:''}
      </div>
    </div>
    ${a.estado==='pendiente'&&a.fecha?`<div class="ac-x">
      <button class="s" onclick="acCumplir('${a.id}')">✓ Cumplido</button>
      <button onclick="acRepro('${a.id}')">Reprogramar</button>
      ${msg?`<button class="w" onclick="acMensaje('${a.id}')">WhatsApp</button>`:''}
    </div>`:''}
  </div>`;
}

/* ===== Cuando no se puede entrar ===== */
function acPuerta(){
  const t={red:['No se pudieron traer los acuerdos','Puede ser la conexión.'],pin:['No se pudo entrar a los acuerdos','El PIN de este usuario cambió. Cerrá sesión y volvé a entrar; si sigue igual, avisale a Roberto.'],espera:['No se pudo entrar a los acuerdos','Hubo muchos intentos con un PIN equivocado. Probá de nuevo en 10 minutos.']}[AC.st];
  return t?`<div class="ac-gate"><b>${t[0]}</b><p>${t[1]}</p><button onclick="acRefrescar()">Probar de nuevo</button></div>`:'';
}
async function acQuitar(id){ const r=await _acRpc('ac_autorizar',{p_equipo:id,p_si:false}); if(!r.ok){_acFalla(r);return;} toast('✓ Ese equipo ya no recibe avisos','ve'); acRefrescar(); }
async function acRefrescar(){
  await acCargar(); const $=i=>document.getElementById(i), f=$('acFicha'), c=$('acInicio'); // la ficha del local no cambia state.view: se mira lo que hay en pantalla
  if($('acPant'))_acPintar(); if(c)c.innerHTML=acInicioHTML(); if(f)f.innerHTML=acFichaHTML(Number(f.dataset.local));
}

/* ===== Inicio, ficha y listado de locales ===== */
function acInicio(){ return AC.st==='no'||!AC.st?'':`<div id="acInicio">${acInicioHTML()}</div>`; }
function acInicioHTML(){
  const cab=(b)=>`<div class="section"><div class="section-title"><span>🤝 Acuerdos con los locales</span>${b}</div>`;
  if(AC.st!=='ok')return cab('')+acPuerta()+'</div>';
  const p=_acPend(), ur=p.filter(a=>_acNivel(a)!=='n'), re=p.filter(a=>_acNivel(a)==='n');
  const r=ur.filter(a=>_acNivel(a)==='r').length, cerca=re.filter(a=>a.dias<=7), muestra=ur.concat(cerca.length+ur.length>=3?cerca:re.slice(0,3-ur.length)); // vencidos, los que vencen ya y los de la semana
  return cab('<button class="ac-add" onclick="acNuevo()">+ Anotar</button>')+
    (r?`<div class="ac-av">${r===1?'Un acuerdo vencido':r+' acuerdos vencidos'}</div>`:'')+
    (muestra.length?`<div class="ac-g">${muestra.map(a=>acCard(a)).join('')}</div>`:'<div class="promo-empty">No hay acuerdos pendientes. Tocá "Anotar" después de hablar con un propietario.</div>')+
    `<button class="ac-ver" onclick="rAcuerdos()">Ver todos${p.length>muestra.length?` (${p.length-muestra.length} más adelante)`:''}</button></div>`;
}
function acFicha(num){ return AC.st==='no'||!AC.st?'':`<div class="detail" id="acFicha" data-local="${Number(num)}">${acFichaHTML(Number(num))}</div>`; }
function acFichaHTML(num){
  const h=`<h3 style="justify-content:space-between"><span>🤝 Lo hablado con este local</span>${AC.st==='ok'?`<button class="ac-add" onclick="acNuevo(${num})">+ Anotar</button>`:''}</h3>`;
  if(AC.st!=='ok')return h+acPuerta();
  const l=AC.d.acuerdos.filter(a=>a.local===num), p=l.filter(a=>a.estado==='pendiente'), c=l.filter(a=>a.estado!=='pendiente');
  const fila=(state.data.alquileres||[]).find(x=>Number(x.LOCAL)===num), hoyN=fila?String(fila.NOMBRE||'').replace(/^\d+\s*-\s*/,'').trim():'';
  const card=a=>acCard(a,true)+(hoyN&&a.titular&&_acNom(a)!==hoyN?`<div class="ac-w" style="margin:-4px 0 10px">Se habló con ${_acE(_acNom(a))}, que estaba antes en este local.</div>`:'');
  return h+(p.length?`<div class="ac-g">${p.map(card).join('')}</div>`:'<div class="promo-empty">Todavía no hay nada anotado.</div>')+(c.length?`<details class="ac-d"><summary>Cerrados (${c.length})</summary>${c.map(card).join('')}</details>`:'');
}
function acChip(num){
  if(AC.st!=='ok')return ''; const a=_acPend().find(x=>x.local===Number(num)); if(!a)return '';
  return `<div class="ac-chip ${_acNivel(a)}">🤝 ${_acF(a.fecha)}, ${_acCuando(a)}</div>`;
}

/* ===== Pantalla propia ===== */
async function rAcuerdos(){
  state.view='acuerdos'; loading('Cargando acuerdos...');
  if(!state.data.alquileres.length)await cargarDatosBase();
  await acCargar();
  render('<div id="acPant"></div>'); _acPintar();
}
function _acPintar(){
  const c=document.getElementById('acPant'); if(!c)return;
  const cab=`<div class="greet"><h2>🤝 Acuerdos con los locales</h2><p style="color:#64748b">Lo que se habló con cada propietario y para cuándo quedó</p></div>`;
  if(AC.st!=='ok'){ c.innerHTML=cab+(AC.st==='no'?'<div class="promo-empty">Esta sección todavía no está activada.</div>':acPuerta()); return; }
  const t=AC.d.acuerdos, g={pend:_acPend(),nota:t.filter(a=>a.estado==='pendiente'&&!a.fecha),cerr:t.filter(a=>a.estado!=='pendiente').sort((x,y)=>x.cerrado_en<y.cerrado_en?1:-1)};
  const tab=(k,l)=>`<button class="${AC.vista===k?'on':''}" onclick="AC.vista='${k}';_acPintar()">${l} <span>${g[k].length}</span></button>`;
  c.innerHTML=cab+`<button class="btn do" style="margin:0 0 14px" onclick="acNuevo()">+ Anotar lo hablado</button>
    <div class="ac-t">${tab('pend','Con fecha')}${tab('nota','Solo anotado')}${tab('cerr','Cerrados')}</div>
    <div class="search"><input type="text" id="acQ" placeholder="Buscar local o palabra" value="${_acE(AC.q)}" oninput="AC.q=this.value;_acLista()"></div>
    <div id="acL"></div>${_acAjustes()}`;
  AC._g=g; _acLista();
}
function _acLista(){
  const q=AC.q.toLowerCase().trim(), l=AC._g[AC.vista].filter(a=>!q||(a.local+' '+_acNom(a)+' '+a.hablado).toLowerCase().includes(q));
  document.getElementById('acL').innerHTML=l.length?`<div class="ac-g">${l.map(a=>acCard(a)).join('')}</div>`:`<div class="promo-empty">${q?'No hay coincidencias.':'No hay nada acá.'}</div>`;
}
function _acAjustes(){
  const d=AC.d, on=d.config.mensaje_propietario, hab=(d.equipos||[]).filter(e=>e.push);
  return `<div class="detail" style="margin-top:20px"><h3>🔔 Avisos</h3>
    <div class="ac-aj"><div><b>Avisarme también en este equipo</b><p>${d.config.dias_antes} días antes, a la mañana, llega una notificación con lo que se habló.</p></div>${d.push?'<span class="ac-si">Activado</span>':'<button onclick="acPush()">Activar</button>'}</div>
    ${d.admin?`<div class="ac-aj"><div><b>Avisarle al propietario</b><p>Un día antes y el mismo día, a la mañana, le llega un recordatorio por Mi Local. No incluye lo que anotan solo para ustedes.</p></div><button class="ac-sw ${on?'on':''}" role="switch" aria-checked="${on}" aria-label="Avisarle al propietario" onclick="acConfig(${!on})"><i></i></button></div>
    ${hab.length?`<div class="ac-aj" style="display:block"><b>Equipos que reciben avisos</b>${hab.map(e=>`<div class="ac-eq"><span>${_acE(e.nombre)}, ${_acE(e.equipo||'equipo')}${e.este?' (este)':''}</span>${e.este?'':`<button onclick="acQuitar('${e.id}')">Quitar</button>`}</div>`).join('')}</div>`:''}`:''}
  </div>`;
}
async function acConfig(v){ const r=await _acRpc('ac_config',{p_mensaje:v}); if(!r.ok){_acFalla(r);return;} acRefrescar(); }
async function acPush(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){ modal(`<h3>🔔 Activar avisos</h3><p style="font-size:14px;line-height:1.5">En iPhone, abrí El Encargado en Safari, tocá <b>Compartir</b> y después <b>Agregar a inicio</b>. Entrá desde ese ícono y volvé a tocar Activar.</p>`); return; }
  try{
    if(await Notification.requestPermission()!=='granted'){ toast('El permiso de avisos quedó bloqueado en este equipo','co'); return; }
    await navigator.serviceWorker.register('sw.js'); const reg=await navigator.serviceWorker.ready;
    const s=atob((AC_VAPID+'='.repeat((4-AC_VAPID.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')), k=Uint8Array.from(s,c=>c.charCodeAt(0));
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
    const r=await _acRpc('ac_push',{p_sub:sub.toJSON()}); if(!r.ok){_acFalla(r);return;} toast('✓ Avisos activados','ve'); acRefrescar();
  }catch(e){ toast('No se pudieron activar los avisos','co'); }
}

/* ===== Cargar ===== */
let _acN=null;
async function acNuevo(num){
  if(!state.data.alquileres.length)await cargarDatosBase();
  _acN={tipo:'pago',co:true};
  const ls=state.data.alquileres.filter(a=>a.NOMBRE).slice().sort((a,b)=>a.LOCAL-b.LOCAL);
  modal(`<h3>🤝 Anotar lo hablado</h3><div class="ac-m">
    <label for="acLoc">Local</label>
    <select id="acLoc"><option value="">Elegí el local</option>${ls.map(l=>`<option value="${l.LOCAL}" ${Number(num)===Number(l.LOCAL)?'selected':''}>${l.LOCAL} · ${_acE(String(l.NOMBRE).replace(/^\d+\s*-\s*/,''))}</option>`).join('')}</select>
    <label>¿En qué quedaron?</label>
    <div class="ac-seg" id="acTipo">${[['pago','Va a pagar'],['otro','Otra cosa'],['nota','Solo anotar']].map(x=>`<button type="button" data-t="${x[0]}" class="${x[0]==='pago'?'on':''}" onclick="_acTipo('${x[0]}')">${x[1]}</button>`).join('')}</div>
    <label for="acHab">Resumen de lo que se habló</label>
    <textarea id="acHab" rows="3" maxlength="2000" placeholder="Ej: paga la mitad ahora y el resto el 10 de enero"></textarea>
    <div class="ac-ver2 on" id="acCo"><div><b id="acCoT"></b><p id="acCoP"></p></div><button type="button" class="ac-sw on" id="acCoS" role="switch" aria-checked="true" aria-label="Que el local vea el resumen" onclick="_acCoT(!_acN.co,1)"><i></i></button></div>
    <div id="acInC"><label for="acIn">🔒 Solo para ustedes <span>(opcional, el local nunca lo ve)</span></label><textarea id="acIn" class="ac-pri" rows="2" maxlength="2000" placeholder="Ej: ya se atrasó dos veces, hay que seguirlo de cerca"></textarea></div>
    <div id="acCajaF"><label for="acFe">¿Para cuándo?</label>
      <div class="ac-q">${_acRap().map(x=>`<button type="button" onclick="_acPon('acFe','${x[1]}')">${x[0]}</button>`).join('')}</div>
      <input type="date" id="acFe" min="${_acHoy()}" onchange="_acVista()">
    </div>
    <div id="acCajaM"><label for="acMo">Monto <span>(si lo dijo)</span></label><input type="number" id="acMo" inputmode="numeric" min="0" placeholder="$" oninput="_acVista()"></div>
    <div id="acCajaA"><div class="ac-aj" style="border:0;padding:4px 0 8px"><b style="font-size:14px">Avisarle al propietario</b><button type="button" class="ac-sw on" id="acAv" role="switch" aria-checked="true" aria-label="Avisarle al propietario" onclick="_acAvT()"><i></i></button></div>
      <div id="acAvD"><div id="acAsC"><label for="acAs">Qué le recordamos</label><input type="text" id="acAs" maxlength="140" placeholder="Ej: dejar libre el pasillo" oninput="_acVista()"></div><div class="ac-bur"><small>Le llega un día antes y el mismo día, en una notificación:</small><span id="acMv"></span></div></div></div>
    <details class="ac-d" style="margin:0"><summary>La charla fue hoy. Cambiar el día</summary><input type="date" id="acCh" aria-label="Día de la charla" value="${_acHoy()}" max="${_acHoy()}"></details>
    <button class="btn do" id="acOk" onclick="acGuardar()">Guardar</button></div>`);
  _acN.avisar=true; _acCoT(true); _acVista();
}
// Si el local ve o no el resumen. "Solo anotar" arranca en no, salvo que ya lo hayan elegido a mano.
function _acCoT(v,mano){ const g=id=>document.getElementById(id); _acN.co=v; if(mano)_acN.coM=1; g('acCo').classList.toggle('on',v); g('acCoS').classList.toggle('on',v); g('acCoS').setAttribute('aria-checked',v);
  g('acCoT').textContent=v?'👁 El local va a leer este resumen':'🔒 El local no lo va a ver'; g('acCoP').textContent=v?'Le queda en Mi Local, con la fecha y el monto.':'Queda solo para ustedes.'; g('acInC').style.display=v||g('acIn').value.trim()?'':'none'; }
function _acAvT(){ _acN.avisar=!_acN.avisar; const b=document.getElementById('acAv'); b.classList.toggle('on',_acN.avisar); b.setAttribute('aria-checked',_acN.avisar); document.getElementById('acAvD').style.display=_acN.avisar?'':'none'; }
// Muestra el mismo texto que arma la base (_ac_mensaje en sql/acuerdos.sql)
function _acTexto(fecha,monto,asunto){ return `Hola, te escribimos de la administración de la Feria del Litoral. Te recordamos lo que acordamos para mañana, ${_acFL(fecha)}: ${asunto||(monto?'el pago de $'+Math.round(monto).toLocaleString('es-AR'):'el pago pendiente')}. Cualquier cosa, avisanos. ¡Gracias!`; }
function _acVista(){
  const g=id=>document.getElementById(id), pago=_acN.tipo==='pago', as=g('acAs').value.trim(), mo=pago?Number(g('acMo').value)||0:0;
  g('acAsC').style.display=pago?'none':'';
  g('acMv').textContent=!g('acFe').value||(!pago&&!as)?'(se arma cuando completes '+(g('acFe').value?'qué le recordamos':'la fecha')+')':_acTexto(g('acFe').value,mo,pago?'':as);
}
function _acRap(){
  const h=_acP(_acHoy()), vi=(5-h.getDay()+7)%7||7, r=[['Mañana',_acMas(1)],['Viernes',_acMas(vi)],['En 7 días',_acMas(7)]];
  const d10=new Date(h.getFullYear(),h.getMonth()+(h.getDate()>=10?1:0),10); r.push(['El 10',_acIso(d10)]);
  const fin=new Date(h.getFullYear(),h.getMonth()+1,0); if(_acIso(fin)>_acHoy())r.push(['Fin de mes',_acIso(fin)]); return r;
}
function _acPon(id,v){ document.getElementById(id).value=v; if(id==='acFe')_acVista(); }
function _acTipo(t){ _acN.tipo=t; document.querySelectorAll('#acTipo button').forEach(b=>b.classList.toggle('on',b.dataset.t===t)); document.getElementById('acCajaF').style.display=t==='nota'?'none':''; document.getElementById('acCajaM').style.display=t==='pago'?'':'none'; document.getElementById('acCajaA').style.display=t==='nota'?'none':''; if(!_acN.coM)_acCoT(t!=='nota'); _acVista(); }
async function acGuardar(){
  const g=id=>document.getElementById(id).value, b=document.getElementById('acOk'); if(b.disabled)return;
  const loc=parseInt(g('acLoc')), hab=g('acHab').trim(), t=_acN.tipo, fe=t==='nota'?null:(g('acFe')||null), mo=t==='pago'?(Number(g('acMo'))||null):null;
  if(!loc){toast('Elegí el local','co');return;} if(!hab){toast('Escribí qué se habló','co');return;} if(t!=='nota'&&!fe){toast('Falta la fecha acordada','co');return;}
  const as=g('acAs').trim(), avi=t!=='nota'&&_acN.avisar; if(avi&&t==='otro'&&!as){toast('Completá qué le recordamos','co');return;}
  b.disabled=true; b.textContent='Guardando...';
  const r=await _acRpc('ac_guardar',{p_local:loc,p_tipo:t,p_hablado:hab,p_fecha:fe,p_monto:mo,p_charla:g('acCh')||null,p_avisar:avi,p_asunto:avi&&t==='otro'?as:null,p_compartir:_acN.co,p_interno:g('acIn').trim()||null});
  b.disabled=false; b.textContent='Guardar';
  if(!r.ok){_acFalla(r);return;}
  cerrarModal(); toast(fe?'✓ Anotado para el '+_acF(fe):'✓ Anotado','ve'); acRefrescar();
}

/* ===== Seguimiento ===== */
async function _acMover(id,acc,fecha,texto,ok){ const r=await _acRpc('ac_mover',{p_id:id,p_accion:acc,p_fecha:fecha||null,p_texto:texto||null}); if(!r.ok){_acFalla(r);return false;} if(ok)toast(ok,'ve'); cerrarModal(); await acRefrescar(); return true; }
function acCumplir(id){
  const a=_acDe(id); if(a.tipo!=='pago'||_acPago(a).ok){ _acMover(id,'cumplido',null,null,'✓ Marcado como cumplido'); return; }
  const {p,m}=_acPago(a);
  modal(`<h3>¿Se cumplió?</h3><p class="ac-p">${p>0?`Desde la charla figuran cargados ${money(p)}${m?' de '+money(m):''}.`:'Desde la charla no figura ningún pago cargado de '+_acE(_acNom(a))+'.'} Si ya pagó, conviene cargar el pago primero.</p>
    <button class="btn do" onclick="cerrarModal();verLocal(${a.local})">Ir a cargar el pago</button><button class="btn ol" onclick="_acMover('${id}','cumplido',null,null,'✓ Marcado como cumplido')">Marcar cumplido igual</button>`);
}
function acRepro(id){
  const a=_acDe(id);
  modal(`<h3>Reprogramar</h3><div class="ac-m"><p class="ac-p">${_acE(_acNom(a))}, estaba para el ${_acFL(a.fecha)}. Lo anterior queda en el historial.${a.compartido?' El local va a ver la fecha nueva.':''}</p>
    <label for="acRF">Nueva fecha</label><div class="ac-q">${_acRap().map(x=>`<button type="button" onclick="_acPon('acRF','${x[1]}')">${x[0]}</button>`).join('')}</div><input type="date" id="acRF" min="${_acHoy()}">
    <label for="acRT">🔒 ¿Qué dijo? <span>(opcional, solo para ustedes)</span></label><textarea id="acRT" rows="2" maxlength="1000"></textarea>
    <button class="btn do" onclick="acReproOk('${id}')">Guardar la nueva fecha</button></div>`);
}
function acReproOk(id){ const f=document.getElementById('acRF').value; if(!f){toast('Elegí la nueva fecha','co');return;} _acMover(id,'reprogramar',f,document.getElementById('acRT').value,'✓ Quedó para el '+_acF(f)); }
function acVer(id){
  const a=_acDe(id), v={creado:h=>'Anotado'+(h.nueva?' para el '+_acF(h.nueva):''),reprogramado:h=>`Pasó del ${_acF(h.antes)} al ${_acF(h.nueva)}`,cumplido:()=>'Marcado como cumplido',cancelado:()=>'No va más',reabierto:()=>'Se volvió a abrir',nota:()=>'Nota',mensaje:()=>'Se abrió el WhatsApp para recordarle',aviso:()=>'Se avisó a la administración',compartido:()=>'Se le mostró el resumen al local',oculto:()=>'Se dejó de mostrar al local',corregido:()=>'Se corrigió el resumen',aviso_prop:h=>Number(h.texto)>0?'Se le avisó al propietario por Mi Local':'No le llegó el aviso al propietario'};
  const pend=a.estado==='pendiente';
  modal(`<h3 style="margin-right:36px">${_acE(_acNom(a))} <small style="font-weight:400;color:#64748b">Local ${a.local}</small></h3><div class="ac-m">
    ${a.fecha?`<p class="ac-p"><b>${_acFL(a.fecha)}</b>${pend?', '+_acCuando(a):''}${a.monto?' · '+money(a.monto):''}</p>`:''}
    ${a.compartido?`<div class="ac-txt ac-loc"><small>👁 El local ve esto en Mi Local</small>${_acE(a.hablado)}</div><div class="ac-lk"><button onclick="acRecado('${id}')">Corregir</button><button onclick="acOcultar('${id}')">Dejar de mostrarlo</button></div>${a.interno?`<div class="ac-txt ac-pri"><small>🔒 Solo para ustedes</small>${_acE(a.interno)}</div>`:''}`
      :`<div class="ac-txt ac-pri"><small>🔒 Solo lo ven ustedes</small>${_acE([a.interno,a.hablado].filter(Boolean).join('\n'))}</div><div class="ac-lk"><button onclick="acRecado('${id}')">Mostrarle un resumen al local</button></div>`}${_acPagoTxt(a)}
    ${pend&&a.mensaje&&_acAv(a)?`<div class="ac-aj" style="border:0;padding:12px 0 6px"><div><b>Avisarle al propietario</b><p>${_acAv(a).t}</p></div><button class="ac-sw ${a.avisar?'on':''}" role="switch" aria-checked="${a.avisar}" aria-label="Avisarle al propietario" onclick="acAvisar('${id}',${!a.avisar})"><i></i></button></div>${a.avisar?`<div class="ac-bur"><small>${a.dias>1?'Lo que le llega un día antes y el mismo día:':'El mensaje:'}</small><span>${_acE(a.dias>1?a.mensaje.replace('acordamos para el ','acordamos para mañana, '):a.mensaje)}</span></div>`:''}`:''}
    <label>Historial</label><ol class="ac-hi">${a.hist.map(h=>`<li><b>${(v[h.accion]||(()=>h.accion))(h)}</b><span>${_acCu(h.cuando)}, ${_acE(h.quien)}</span>${h.texto&&!/^aviso/.test(h.accion)?`<p>${_acE(h.texto)}</p>`:''}</li>`).join('')}</ol>
    <label for="acNt">🔒 Agregar una nota <span>(solo para ustedes)</span></label><textarea id="acNt" rows="2" maxlength="1000" placeholder="Ej: llamó y dijo que viene el sábado"></textarea>
    <button class="btn do" style="margin-top:0" onclick="acNota('${id}')">Agregar nota</button>
    <div class="ac-x" style="padding:12px 0 0;border:0">${pend&&a.fecha?`<button class="s" onclick="acCumplir('${id}')">✓ Cumplido</button><button onclick="acRepro('${id}')">Reprogramar</button>`:''}${pend?`<button onclick="_acMover('${id}','cancelado',null,null,'Archivado en Cerrados')">No va más</button>`:`<button onclick="_acMover('${id}','reabrir',null,null,'✓ Abierto de nuevo')">Volver a abrir</button>`}${pend&&a.mensaje?`<button class="w" onclick="acMensaje('${id}')">WhatsApp</button>`:''}<button onclick="cerrarModal();verLocal(${a.local})">Ver el local</button></div></div>`);
}
function acNota(id){ const t=document.getElementById('acNt').value.trim(); if(!t){toast('Escribí la nota','co');return;} _acMover(id,'nota',null,t,'✓ Nota agregada'); }

function acRecado(id){
  const a=_acDe(id), c=a.compartido;
  modal(`<h3 style="margin-right:36px">${c?'Corregir el resumen':'Mostrarle un resumen al local'}</h3><div class="ac-m"><p class="ac-p">${c?'El local ve el texto nuevo. El anterior queda en el historial de ustedes.':'Lo que habían anotado era solo para ustedes. Escribí acá lo que puede leer '+_acE(_acNom(a))+'; lo de ustedes queda guardado aparte.'}</p>
    ${c?'':`<div class="ac-txt ac-pri" style="margin-bottom:10px"><small>🔒 Lo que anotaron ustedes</small>${_acE(a.hablado)}</div>`}
    <label for="acRe">👁 Lo que va a leer el local</label><textarea id="acRe" rows="4" maxlength="2000">${c?_acE(a.hablado):''}</textarea>
    <button class="btn do" onclick="acRecadoOk('${id}')">${c?'Guardar':'Mostrárselo'}</button></div>`);
}
async function acRecadoOk(id){ const t=document.getElementById('acRe').value.trim(); if(!t){toast('Escribí el resumen','co');return;} const r=await _acRpc('ac_recado',{p_id:id,p_mostrar:true,p_texto:t}); if(!r.ok){_acFalla(r);return;} toast('✓ El local ya lo ve en Mi Local','ve'); cerrarModal(); acRefrescar(); }
async function acOcultar(id){ const r=await _acRpc('ac_recado',{p_id:id,p_mostrar:false,p_texto:null}); if(!r.ok){_acFalla(r);return;} toast('✓ El local ya no lo ve','ve'); cerrarModal(); acRefrescar(); }
async function acAvisar(id,si){ const r=await _acRpc('ac_mover',{p_id:id,p_accion:si?'avisar_si':'avisar_no',p_fecha:null,p_texto:null}); if(!r.ok){_acFalla(r);return;} await acRefrescar(); acVer(id); }

/* ===== WhatsApp a mano, para el que no tiene los avisos de Mi Local ===== */
function acMensaje(id){
  const a=_acDe(id), f=(state.data.alquileres||[]).find(x=>Number(x.LOCAL)===a.local), tel=f&&f.TELEFONO;
  modal(`<h3 style="margin-right:36px">WhatsApp a ${_acE(_acNom(a))}</h3><div class="ac-m"><p class="ac-p">Lo que anotaron de la charla no va en el mensaje.</p><textarea id="acMs" rows="6">${_acE(a.mensaje)}</textarea>
    ${tel?`<button class="btn wa" onclick="acMensajeOk('${id}')">Abrir WhatsApp</button>`:'<div class="alert"><div class="alert-text">Este local no tiene teléfono cargado.</div></div>'}</div>`);
}
function acMensajeOk(id){ const a=_acDe(id), f=state.data.alquileres.find(x=>Number(x.LOCAL)===a.local); abrirWhatsApp(document.getElementById('acMs').value, f.TELEFONO); _acMover(id,'mensaje'); }

(function(){ const s=document.createElement('style'); s.textContent=`
.ac-add{background:var(--az);color:#fff;border:0;border-radius:10px;padding:10px 14px;font:700 13px 'DM Sans',sans-serif;cursor:pointer}
.ac-g{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);align-items:start}@media(min-width:900px){.ac-g{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}}
.ac-int{color:#6b4e0f;background:#fdf6e3;border-radius:8px;padding:6px 9px;font-size:13px}.ac-ve{margin-top:6px}
.ac-ver2{display:flex;gap:12px;align-items:center;justify-content:space-between;border-radius:12px;padding:10px 12px;margin:-2px 0 10px;background:#f1f5f9;color:#334155}.ac-ver2.on{background:#e3eefc;color:#143a6b}.ac-ver2 b{font-size:14px}.ac-ver2 p{font-size:12.5px;line-height:1.4;margin-top:1px}
.ac-txt small{display:block;font-size:12px;font-weight:700;margin-bottom:3px}.ac-txt.ac-loc{background:#e3eefc}.ac-txt.ac-loc small{color:#143a6b}.ac-txt.ac-pri,.modal .ac-m textarea.ac-pri{background:#fdf6e3}.ac-txt.ac-pri small{color:#6b4e0f}
.ac-lk{display:flex;flex-wrap:wrap;gap:4px 16px;margin:2px 0 8px}.ac-lk button{background:none;border:0;min-height:38px;padding:0 2px;color:var(--az);font:600 13px 'DM Sans',sans-serif;text-decoration:underline;cursor:pointer}
.ac-c{--b:#e2e8f0;--f:#f1f5f9;--t:#334155;background:#fff;border:1px solid var(--b);border-radius:14px;overflow:hidden;margin-bottom:0}
.ac-c.r{--b:#f5a3a3;--f:#fee2e2;--t:#991b1b}.ac-c.a{--b:#efc55a;--f:#fef3c7;--t:#854d0e}.ac-c.v{--b:#86d3b0;--f:#d1fae5;--t:#065f46}.ac-c.cumplido,.ac-c.cancelado{opacity:.8}
.ac-top{display:flex;gap:12px;padding:12px;cursor:pointer}.ac-f{flex:0 0 52px;height:56px;border-radius:10px;background:var(--f);color:var(--t);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.ac-f b{font:400 28px 'Bebas Neue','DejaVu Sans Condensed',sans-serif}.ac-f span{font-size:12px;font-weight:700}
.ac-b{flex:1;min-width:0}.ac-n{font-size:15px;font-weight:700;color:var(--az);overflow-wrap:anywhere}.ac-n small{font-weight:400;font-size:12px;color:#64748b}
.ac-w{font-size:12.5px;color:#526075;margin-top:2px}.ac-w b{color:var(--t)}
.ac-h{font-size:14px;line-height:1.45;color:#0f172a;margin-top:6px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.ac-pg{font-size:13px;font-weight:600;margin-top:6px}.ac-pg.ok{color:#047857}.ac-pg.me{color:#854d0e}.ac-pg.no{color:#64748b;font-weight:500}
.ac-x{display:flex;flex-wrap:wrap;gap:8px;padding:0 12px 12px}.ac-x button,.ac-q button,.ac-aj>button:not(.ac-sw),.ac-eq button{flex:1 1 auto;min-height:42px;border:1px solid #cbd5e1;background:#fff;color:var(--az);border-radius:10px;padding:0 12px;font:600 13px 'DM Sans',sans-serif;cursor:pointer}
.ac-x .s{background:var(--az);border-color:var(--az);color:#fff}.ac-x .w{border-color:#1a9e4b;color:#0f7a37}
.ac-bur{background:#e7f6ec;border-radius:12px;padding:11px 13px;font-size:14px;line-height:1.45;color:#0f172a;margin-bottom:10px;overflow-wrap:anywhere}.ac-bur small{display:block;color:#3f6b50;font-size:12.5px;margin-bottom:3px}
.ac-av{font-size:13px;font-weight:700;color:#991b1b;margin:0 0 8px}.ac-ver{width:100%;margin-top:10px;min-height:42px;background:none;border:0;color:var(--az);font:600 13px 'DM Sans',sans-serif;text-decoration:underline;cursor:pointer}
.ac-gate{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;margin-bottom:10px;font-size:15px}.ac-gate p{font-size:13.5px;color:#526075;line-height:1.45;margin:4px 0 12px}
.ac-gate button{background:var(--do);color:var(--az);border:0;border-radius:10px;min-height:42px;padding:0 16px;font:700 14px 'DM Sans',sans-serif;cursor:pointer}
.ac-chip{display:inline-block;font-size:12px;font-weight:600;border-radius:8px;padding:4px 9px;background:#f1f5f9;color:#334155}.ac-chip.r{background:#fee2e2;color:#991b1b}.ac-chip.a{background:#fef3c7;color:#854d0e}.ac-chip.v{background:#d1fae5;color:#065f46}
.ac-t{display:flex;gap:6px;margin-bottom:12px}.ac-t button{flex:1;min-height:44px;border:1px solid #cbd5e1;background:#fff;border-radius:10px;font:600 13px 'DM Sans',sans-serif;color:#334155;cursor:pointer;padding:0 4px}.ac-t button.on{background:var(--az);color:#fff;border-color:var(--az)}.ac-t span{opacity:.7}
.ac-m label{display:block;font-size:13px;font-weight:700;color:#334155;margin:6px 0 5px}.ac-m label span{font-weight:400;color:#64748b}.modal .ac-m input,.modal .ac-m select,.modal .ac-m textarea{font-size:16px;padding:12px;background:#fff;color:#0f172a}.ac-m textarea{resize:vertical}
.ac-m input[type=date]{min-height:48px;-webkit-appearance:none;appearance:none}
.ac-seg{display:flex;gap:6px;margin-bottom:10px}.ac-seg button{flex:1;min-height:46px;border:1px solid #cbd5e1;background:#fff;border-radius:10px;font:600 13.5px 'DM Sans',sans-serif;color:#334155;cursor:pointer}.ac-seg button.on{background:var(--az);color:#fff;border-color:var(--az)}
.ac-q{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.ac-q button{min-height:38px;padding:0 10px}
.ac-p{font-size:14px;line-height:1.5;color:#334155;margin-bottom:10px}.ac-txt{background:#f1f5f9;border-radius:12px;padding:12px;font-size:15px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.ac-hi{list-style:none;margin:0 0 8px;font-size:13.5px}.ac-hi li{border-left:2px solid #cbd5e1;padding:0 0 10px 12px;margin-left:4px}.ac-hi span{display:block;color:#64748b;font-size:12.5px}.ac-hi p{margin-top:3px;overflow-wrap:anywhere}
.ac-aj{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid #f1f5f9;font-size:14px}.ac-aj:first-of-type{border:0;padding-top:0}.ac-aj p{font-size:13px;color:#526075;line-height:1.4;margin-top:2px}.ac-aj>button:not(.ac-sw),.ac-eq button{flex:0 0 auto}
.ac-si{color:#047857;font-weight:700;font-size:13px}.ac-sw{flex:0 0 52px;height:30px;border-radius:15px;border:0;background:#cbd5e1;position:relative;cursor:pointer}.ac-sw i{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}.ac-sw.on{background:#0f9d58}.ac-sw.on i{left:25px}
.ac-eq{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:44px;font-size:13.5px}.ac-d{margin-top:10px;font-size:14px}.ac-d summary{cursor:pointer;padding:8px 0;font-weight:600;color:#334155}.ac-d .ac-c{margin-bottom:10px}
`; document.head.appendChild(s); })();
