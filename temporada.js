// Temporada del portal (portada y tiendas): verano.
// El horario de verano arranca el miércoles 6/1/2027; hasta ese día los textos lo aclaran solos.
// Para tocar un horario o un texto, es acá.
window.TEMPORADA=(function(){
  var ARRANQUE='2027-01-06';
  function hoy(){ return new Date(Date.now()-3*3600000).toISOString().slice(0,10); }   // Argentina = UTC-3
  function yaArranco(){ return hoy()>=ARRANQUE; }

  // Días con horario especial, 'AAAA-MM-DD': [abre, cierra], o null si está cerrado. Ahora no hay ninguno.
  var ESPECIAL={};
  // Los mismos días para mostrar en las listas: {d:'AAAA-MM-DD', h:'10 a 18 hs', nota:'...', destacado:true}
  var FECHAS=[];
  // Horario de un día: iso 'AAAA-MM-DD', dow 0=domingo
  function horario(iso,dow){
    if(iso in ESPECIAL) return ESPECIAL[iso];
    if(dow===1||dow===2) return null;                                  // lun y mar: cerrado
    if(dow>=3&&dow<=5) return [17,21];                                 // mié a vie
    return [10,21];                                                    // sáb y dom
  }
  var VERANO=[['Miércoles a viernes','17 a 21 hs'],['Sábados y domingos','10 a 21 hs'],['Lunes y martes','Cerrado']];
  function textos(){
    var d=yaArranco();
    return {
      banner:d?'/banner-verano-2027.jpg':'/banner-verano-2027-desde6.jpg',
      bannerCel:d?'/banner-verano-2027-cel.jpg':'/banner-verano-2027-desde6-cel.jpg',
      alt:'¡Verano en la Feria! Lito toma sol en la costa. Horarios de verano: miércoles a viernes de 17 a 21'+(d?'':' desde el miércoles 6 de enero')+', sábados y domingos de 10 a 21, lunes y martes cerrado',
      titulo:'Verano', seccion:'Para estrenar este verano'
    };
  }
  // Cartel debajo del banner
  function cartel(){
    if(yaArranco()) return {t:'Vení a la tardecita',s:'Miércoles a viernes, de 17 a 21 hs'};
    return {t:'¡Ya es verano en la Feria!',s:hoy()<'2027-01-04'?'Este fin de semana: 10 a 21 hs':'Volvemos el miércoles 6 a las 17 hs'};
  }
  function especiales(){ var h=hoy(); return FECHAS.filter(function(x){ return x.d>=h; }); }   // las que todavía no pasaron
  function fila(a,b){ return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;margin-bottom:6px;background:#FFF8EA;border:1px solid #EFE3CC;color:#1C1420"><div style="font-weight:800;font-size:14px">'+a+'</div><div style="font-weight:800;font-size:14px;white-space:nowrap">'+b+'</div></div>'; }
  function veranoHTML(){ return '<div style="font-weight:900;font-size:16px;margin:16px 0 10px;color:#1C1420">Horario de verano'+(yaArranco()?'':' <span style="font-weight:600;font-size:13px;color:#6E6676">desde el miércoles 6/1</span>')+'</div>'+VERANO.map(function(x){ return fila(x[0],x[1]); }).join(''); }
  // Franja de las tiendas
  function franja(){ return {t:'¡Verano en la Feria!',s:yaArranco()?'Mié a vie: 17 a 21 · Sáb y dom: 10 a 21':'Sáb y dom: 10 a 21 · Mié a vie: 17 a 21, desde el 6/1'}; }
  // La campaña de Navidad que quedó cargada en la base se muestra como la temporada actual.
  // Los productos y precios que eligieron los locales no se tocan. Una campaña nueva se muestra tal cual.
  function campania(c){
    if(!c||!/navid/i.test(String(c.titulo_publico||'')+' '+String(c.nombre||''))) return c;
    var o={}; for(var k in c) o[k]=c[k];
    o.titulo_publico='Verano'; o.color='#E80B5E'; o.cta_texto='Ver productos'; o.popup_activo=false;
    o.fecha_inicio=null; o.fecha_fin=null; o.evento_html='';
    o.horarios_json=JSON.stringify(especiales()); o.horarios_titulo='Horarios especiales'; o.programa_html=veranoHTML();
    o.countdown_fecha=''; o.countdown_titulo=''; o.countdown_fin='';
    return o;
  }
  return {hoy:hoy,yaArranco:yaArranco,horario:horario,textos:textos,cartel:cartel,especiales:especiales,veranoHTML:veranoHTML,franja:franja,campania:campania};
})();
