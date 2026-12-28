// Temporada del portal (portada y tiendas): fin de año, Año Nuevo y verano.
// Cambia sola según la fecha de Argentina. Para tocar un horario o un texto, es acá.
window.TEMPORADA=(function(){
  function hoy(){ return new Date(Date.now()-3*3600000).toISOString().slice(0,10); }   // Argentina = UTC-3
  function horaAR(){ var d=new Date(Date.now()-3*3600000); return d.getUTCHours()+d.getUTCMinutes()/60; }
  function fase(){ var h=hoy(); return h<'2027-01-01'?'fin':(h<'2027-01-06'?'ano':'verano'); }

  // Días con horario especial: [abre, cierra] o null si está cerrado
  var ESPECIAL={'2026-12-30':[10,21],'2026-12-31':[10,18.5],'2027-01-01':null};
  // Horario de un día: iso 'AAAA-MM-DD', dow 0=domingo
  function horario(iso,dow){
    if(iso in ESPECIAL) return ESPECIAL[iso];
    if(dow===1||dow===2) return null;                                  // lun y mar: cerrado
    if(dow>=3&&dow<=5) return [iso>='2027-01-01'?17:15,21];            // mié a vie (verano: 17 a 21)
    return [10,21];                                                    // sáb y dom
  }
  var FIN=[
    {d:'2026-12-30',h:'10 a 21 hs'},
    {d:'2026-12-31',h:'10 a 18:30 hs',nota:'Último día del año para comprar',destacado:true},
    {d:'2027-01-01',h:'Cerrado'}
  ];
  var VERANO=[['Miércoles a viernes','17 a 21 hs'],['Sábados y domingos','10 a 21 hs'],['Lunes y martes','Cerrado']];
  var T={
    fin:{banner:'/banner-fin-de-anio.jpg',alt:'¡Se viene el 2027! Horarios de fin de año: miércoles 30 de 10 a 21, jueves 31 de 10 a 18:30, viernes 1 cerrado',titulo:'Fin de Año',seccion:'Para estrenar en Año Nuevo'},
    ano:{banner:'/banner-anio-nuevo.jpg',alt:'¡Feliz 2027! Horarios de enero: sábados y domingos de 10 a 21, miércoles a viernes de 17 a 21 desde el 6/1, lunes y martes cerrado',titulo:'Año Nuevo',seccion:'Para estrenar en el 2027'},
    verano:{banner:'/banner-verano.jpg',alt:'Verano en la Feria. Miércoles a viernes de 17 a 21, sábados y domingos de 10 a 21, lunes y martes cerrado',titulo:'Verano',seccion:'Para estrenar este verano'}
  };
  function cerroElAnio(){ return hoy()==='2026-12-31'&&horaAR()>=18.5; }
  // Fechas especiales que todavía no pasaron
  function especiales(){ var h=hoy(); return FIN.filter(function(x){ return x.d>=h; }); }
  function fila(a,b){ return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;margin-bottom:6px;background:#FAF7F9;border:1px solid #EBE4EA;color:#1C1420"><div style="font-weight:800;font-size:14px">'+a+'</div><div style="font-weight:800;font-size:14px;white-space:nowrap">'+b+'</div></div>'; }
  function veranoHTML(){ return '<div style="font-weight:900;font-size:16px;margin:16px 0 10px;color:#1C1420">Horario de verano'+(fase()==='verano'?'':' <span style="font-weight:600;font-size:13px;color:#6E6676">desde el miércoles 6/1</span>')+'</div>'+VERANO.map(function(x){ return fila(x[0],x[1]); }).join(''); }
  // Lo que hay que saber del 1 al 5 de enero
  function avisoEnero(){ var h=hoy(); return h==='2027-01-01'?'Hoy viernes 1/1: cerrado':(h<'2027-01-04'?'Sábado y domingo: 10 a 21 hs':'Volvemos el miércoles 6/1 a las 17 hs'); }
  // Franja de las tiendas: título y texto, o null cuando no corresponde
  function franja(){
    var f=fase(); if(f==='verano') return null;
    if(f==='ano') return {t:'¡Feliz 2027!',s:avisoEnero()};
    if(cerroElAnio()) return {t:'¡Feliz 2027!',s:'Viernes 1/1: cerrado'};
    return {t:hoy()==='2026-12-31'?'Hoy abrimos hasta las 18:30':'Estrená el 2027 en la Feria',s:'Mié 30: 10 a 21 · Jue 31: 10 a 18:30 · Vie 1: cerrado'};
  }
  // La campaña de Navidad que quedó cargada en la base se muestra como la temporada actual.
  // Los productos y precios que eligieron los locales no se tocan. Una campaña nueva se muestra tal cual.
  function campania(c){
    if(!c||!/navid/i.test(String(c.titulo_publico||'')+' '+String(c.nombre||''))) return c;
    var f=fase(), o={}; for(var k in c) o[k]=c[k];
    o.titulo_publico=T[f].titulo; o.color='#E80B5E'; o.cta_texto='Ver productos'; o.popup_activo=false;
    o.fecha_inicio=null; o.fecha_fin=null; o.evento_html='';
    o.horarios_json=JSON.stringify(especiales()); o.horarios_titulo='Horarios de fin de año'; o.programa_html=veranoHTML();
    o.countdown_fecha=f==='fin'?'2027-01-01T00:00:00-03:00':''; o.countdown_titulo='el 2027'; o.countdown_fin='¡Feliz 2027!';
    return o;
  }
  return {hoy:hoy,fase:fase,horario:horario,textos:function(){ return T[cerroElAnio()?'ano':fase()]; },avisoEnero:avisoEnero,especiales:especiales,veranoHTML:veranoHTML,franja:franja,campania:campania,cerroElAnio:cerroElAnio};
})();
