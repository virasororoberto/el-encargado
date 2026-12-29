/* Mi Local: lo que el local acordó con la administración. Los datos salen de ac_mi_local (sql/acuerdos-3-recado.sql),
   que controla número y clave y devuelve solo lo que la administración eligió mostrarle a ese local. */
function acMLHtml(d, vistos, wa){
  const L=(d&&d.acuerdos)||[]; if(!L.length)return '';
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const P=iso=>{const p=String(iso).split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);}, dif=iso=>Math.round((P(iso)-P(d.hoy))/864e5);
  const corta=iso=>{const x=P(iso);return ['dom','lun','mar','mié','jue','vie','sáb'][x.getDay()]+' '+x.getDate()+'/'+(x.getMonth()+1);};
  const larga=iso=>{const x=P(iso);return ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][x.getDay()]+' '+x.getDate()+' de '+['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][x.getMonth()];};
  const card=a=>{
    const n=a.fecha?dif(a.fecha):null, pend=a.estado==='pendiente';
    const tit=a.tipo==='pago'?(a.monto?'Pago de $'+Math.round(a.monto).toLocaleString('es-AR'):'Pago'):a.tipo==='otro'?'Lo que acordamos':'Lo que hablamos';
    const cuando=a.fecha?'Para el '+larga(a.fecha)+(pend&&n>=0&&!a.pagado?(n===0?', es hoy':n===1?', es mañana':', faltan '+n+' días'):''):'';
    const est=a.estado==='cumplido'?['ok','✓ Cumplido']:a.estado==='cancelado'?['no','Quedó sin efecto']:a.pagado?['ok','✓ Ya figura tu pago']:!a.fecha?null:n<0?['ve','Pasó la fecha']:['pe','Pendiente'];
    return `<div class="mla-c${pend?'':' cer'}"><div class="mla-h"><b>${tit}</b>${est?`<span class="mla-e ${est[0]}">${est[1]}</span>`:''}${pend&&vistos&&!vistos[a.id]?'<span class="mla-n">Nuevo</span>':''}</div>
      ${cuando?`<div class="mla-f">${cuando}</div>`:''}${pend&&a.antes&&a.antes!==a.fecha?`<div class="mla-s">Cambió la fecha: antes era el ${corta(a.antes)}</div>`:''}
      <p>${E(a.resumen)}</p><div class="mla-s">Lo hablamos el ${corta(a.charla)}</div></div>`;
  };
  const p=L.filter(a=>a.estado==='pendiente'), c=L.filter(a=>a.estado!=='pendiente');
  return `<style>.mla-c{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;margin-bottom:10px}.mla-c.cer{background:#f8fafc}.mla-h{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.mla-h b{font-size:16px;font-weight:800;color:#0a1628;flex:1 1 auto}
.mla-e,.mla-n{font-size:12px;font-weight:700;border-radius:8px;padding:3px 9px}.mla-e.pe{background:#fef3c7;color:#854d0e}.mla-e.ok{background:#dcfce7;color:#166534}.mla-e.ve{background:#fee2e2;color:#991b1b}.mla-e.no{background:#e2e8f0;color:#475569}.mla-n{background:#1f3a6b;color:#fff}
.mla-f{font-size:14px;font-weight:600;color:#1f3a6b;margin-top:4px}.mla-c p{font-size:15px;line-height:1.5;color:#0f172a;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere}.mla-s{font-size:12.5px;color:#64748b}
.mla-d summary{cursor:pointer;font-size:14px;font-weight:700;color:#1f3a6b;padding:8px 8px 12px}.mla-w{display:block;font-size:13px;color:#475569;margin:0 8px;line-height:1.45}.mla-w a{color:#1f3a6b;font-weight:700}</style>
    <div class="sec"><div class="sec-t">Lo que hablamos con vos</div>${p.map(card).join('')}${c.length?`<details class="mla-d"${p.length?'':' open'}><summary>Anteriores (${c.length})</summary>${c.map(card).join('')}</details>`:''}
    <div class="mla-w">¿Algo no es como lo hablamos? ${wa?`<a href="${E(wa)}" target="_blank" rel="noopener">Escribile a la administración</a>`:'Avisale a la administración'}.</div></div>`;
}
async function cargarAcuerdosML(){
  const c=document.getElementById('acuerdosML'), num=parseInt(SES.num,10); if(!c||!num)return;
  let d=null; try{ const r=await _sb.rpc('ac_mi_local',{p_local:num,p_clave:String(SES.clave||'')}); d=r&&r.data; }catch(e){}
  if(!d||!d.ok||parseInt(SES.num,10)!==num||!document.body.contains(c))return;
  const k='acuerdos_vistos_'+num; let v={}; try{ v=JSON.parse(localStorage.getItem(k)||'{}'); }catch(e){}
  c.innerHTML=acMLHtml(d,v,CONFIG.WHATSAPP_ADMIN?'https://wa.me/'+CONFIG.WHATSAPP_ADMIN+'?text='+encodeURIComponent('Hola, soy del Local '+num+'. Te escribo por lo que acordamos: '):'');
  try{ const n={}; d.acuerdos.forEach(a=>n[a.id]=1); localStorage.setItem(k,JSON.stringify(n)); }catch(e){}
}
