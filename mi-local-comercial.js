/* Mi Local · "Tu sección comercial con IA"
   Banner violeta arriba de la campaña que abre una pantalla completa con:
   1) publicaciones listas para los 3 productos más baratos que se pueden publicar
      (texto escrito con IA en el servidor, /api/publicaciones; si no hay IA, un texto armado acá)
   2) publicaciones a pedido: el local elige un producto y la IA escribe una más, con cupo semanal
      que controla la base (portal_config "ia_cupo_semanal"); se guardan en "Mis publicaciones generadas"
   3) grupos de Facebook para publicar (los carga la administración en portal_config "grupos_facebook").
   El precio, los talles y la ubicación salen siempre del producto real, nunca de la IA.
   No publica nada solo: el local copia o comparte y elige dónde.
   Sintaxis ES2017 a propósito (celulares viejos). */
(function(){
  'use strict';

  var CANTIDAD = 3;
  var CTA_BASE = '¡Consultanos por disponibilidad y vení a conocernos!';

  var MSG_LIMITE = 'Ya utilizaste todas tus publicaciones con IA de esta semana. Tu cupo se renovará el próximo lunes. Mientras tanto, podés seguir compartiendo las publicaciones que ya generaste';

  var CSS = [
    '.sc-cta{display:flex;align-items:center;gap:12px;width:calc(100% - 8px);margin:14px 4px 0;padding:14px 14px 14px 16px;border:none;border-radius:16px;cursor:pointer;font-family:inherit;text-align:left;color:#fff;background:linear-gradient(110deg,#4c1d95 0%,#6d28d9 45%,#a21caf 100%);box-shadow:0 8px 22px rgba(109,40,217,.35);-webkit-tap-highlight-color:transparent}',
    '.sc-cta:active{transform:scale(.985)}',
    '.sc-ia{display:inline-flex;align-items:center;justify-content:center;gap:3px;min-width:44px;height:44px;padding:0 8px;border-radius:12px;background:rgba(255,255,255,.18);font-weight:900;font-size:15px;letter-spacing:.5px}',
    '.sc-cta-sep{width:1px;align-self:stretch;background:rgba(255,255,255,.35)}',
    '.sc-cta-tx{flex:1;min-width:0;font-size:17px;font-weight:800;line-height:1.2}',
    '.sc-cta-ar{width:30px;height:30px;flex:0 0 30px;border-radius:50%;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700}',
    '#scOverlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:300;background:#eef1f8;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.sc-bar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 12px;background:#1e3a8a;color:#fff;box-shadow:0 2px 10px rgba(15,23,42,.2)}',
    '.sc-back{display:inline-flex;align-items:center;gap:4px;border:none;background:rgba(255,255,255,.16);color:#fff;border-radius:10px;padding:8px 12px 8px 8px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.sc-back b{font-size:20px;line-height:1}',
    '.sc-bar-loc{flex:1;min-width:0;text-align:right}',
    '.sc-bar-loc b{display:block;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc-bar-loc span{display:block;font-size:11px;opacity:.8}',
    '.sc-wrap{max-width:560px;margin:0 auto;padding:0 12px 40px}',
    '.sc-head{display:flex;align-items:center;gap:14px;margin:14px 0 0;padding:18px 16px;border-radius:20px;color:#fff;background:linear-gradient(115deg,#3b0764 0%,#6d28d9 55%,#9333ea 100%);box-shadow:0 10px 26px rgba(76,29,149,.3)}',
    '.sc-head .sc-ia{min-width:52px;height:52px;font-size:18px}',
    '.sc-h1{font-size:21px;font-weight:900;line-height:1.15}',
    '.sc-h2{font-size:13px;opacity:.92;margin-top:4px;line-height:1.35}',
    '.sc-sub{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.5px;margin:18px 4px 8px}',
    '.sc-aviso{margin:0 2px 10px;padding:10px 12px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;line-height:1.4}',
    '.sc-card{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:10px;margin-bottom:12px;box-shadow:0 2px 10px rgba(15,23,42,.06)}',
    '.sc-top{display:flex;gap:12px;align-items:stretch}',
    '.sc-img{width:108px;height:132px;flex:0 0 108px;border-radius:12px;object-fit:cover;background:#f1f5f9}',
    '.sc-info{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.sc-badge{align-self:flex-start;display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;color:#6d28d9;background:#ede9fe;border-radius:20px;padding:3px 9px;margin-bottom:5px}',
    '.sc-badge-gris{color:#475569;background:#f1f5f9}',
    '.sc-tit{font-size:15.5px;font-weight:900;line-height:1.2;color:#0f172a}',
    '.sc-desc{font-size:13px;color:#334155;margin-top:4px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.sc-precio{font-size:17px;font-weight:900;color:#15803d;margin-top:6px}',
    '.sc-precio s{font-size:12px;color:#94a3b8;font-weight:600;margin-left:6px}',
    '.sc-cargando{color:#94a3b8;font-style:italic}',
    '.sc-full{display:none;margin-top:10px;padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:14px;line-height:1.5;color:#0f172a;white-space:pre-wrap;word-wrap:break-word}',
    '.sc-ver{display:block;width:100%;margin-top:8px;border:none;background:none;color:#6d28d9;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;padding:4px}',
    '.sc-acc{display:flex;gap:6px;margin-top:6px}',
    '.sc-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:4px;border:none;border-radius:11px;padding:11px 6px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;text-decoration:none;white-space:nowrap}',
    '.sc-btn:disabled{opacity:.55;cursor:default}',
    '.sc-btn-cop{background:#6d28d9;color:#fff}',
    '.sc-btn-sh{background:#16a34a;color:#fff}',
    '.sc-btn-gh{background:#fff;color:#334155;border:1px solid #cbd5e1}',
    '.sc-nuevas{width:100%;margin:2px 0 0;padding:13px;border-radius:14px;border:1.5px dashed #a78bfa;background:#faf5ff;color:#5b21b6;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit}',
    '.sc-nuevas:disabled{opacity:.6;cursor:default}',
    '.sc-vacio{margin:16px 2px;padding:22px 16px;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;text-align:center;font-size:13px;color:#475569;line-height:1.5}',
    '.sc-vacio b{display:block;font-size:15px;color:#0f172a;margin:6px 0 4px}',
    '.sc-fb{margin-top:22px;border-radius:18px;overflow:hidden;background:#fff;border:1px solid #dbeafe;box-shadow:0 2px 10px rgba(15,23,42,.06)}',
    '.sc-fb-head{display:flex;align-items:center;gap:12px;padding:14px;color:#fff;background:linear-gradient(110deg,#1e3a8a,#1d4ed8)}',
    '.sc-fb-head b{display:block;font-size:16px;font-weight:900}',
    '.sc-fb-head span{display:block;font-size:12px;opacity:.9;margin-top:2px;line-height:1.35}',
    '.sc-flogo{width:42px;height:42px;flex:0 0 42px;border-radius:50%;background:#fff;color:#1d4ed8;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:28px;font-family:Arial,Helvetica,sans-serif;line-height:1;padding-top:6px;box-sizing:border-box}',
    '.sc-row{display:flex;align-items:center;gap:12px;padding:11px 12px;border-top:1px solid #eef2f7}',
    '.sc-row:first-child{border-top:none}',
    '.sc-gico{width:46px;height:46px;flex:0 0 46px;border-radius:12px;background:#dbeafe;color:#1d4ed8;display:flex;align-items:center;justify-content:center;font-size:22px;object-fit:cover}',
    '.sc-rtx{flex:1;min-width:0}',
    '.sc-rtx b{display:block;font-size:15px;color:#0f172a;line-height:1.2}',
    '.sc-rtx span{display:block;font-size:12px;color:#64748b;margin-top:2px}',
    '.sc-btn-fb{flex:0 0 auto;background:#1d4ed8;color:#fff;padding:10px 12px}',
    '.sc-pie{font-size:11px;color:#94a3b8;text-align:center;margin-top:14px;line-height:1.4}',
    '#scToast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);opacity:0;z-index:400;max-width:90vw;background:#0f172a;color:#fff;padding:11px 16px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.3);transition:all .2s;pointer-events:none;text-align:center}',
    '#scToast.show{opacity:1;transform:translate(-50%,0)}',
    '.sc-cupo{margin:8px 2px 0;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid #e9d5ff}',
    '.sc-cupo-tx{font-size:13px;font-weight:700;color:#4c1d95}',
    '.sc-cupo-bar{height:7px;border-radius:7px;background:#ede9fe;margin:7px 0 6px;overflow:hidden}',
    '.sc-cupo-bar i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#7c3aed,#c026d3)}',
    '.sc-cupo-ren{font-size:11.5px;color:#64748b}',
    '.sc-cupo-fin{margin-top:8px;font-size:12.5px;line-height:1.4;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 10px}',
    '.sc-btn-del{flex:0 0 auto;background:#fff;color:#b91c1c;border:1px solid #fecaca;padding:11px 10px}',
    '.sc-solotxt{display:block;margin:6px auto 0;border:none;background:none;color:#64748b;font-size:12px;text-decoration:underline;cursor:pointer;font-family:inherit}',
    '.sc-fb-vacio{padding:16px 14px;font-size:13px;color:#475569;line-height:1.45;text-align:center}',
    '#scSel{position:fixed;top:0;right:0;bottom:0;left:0;z-index:350;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center}',
    '.sc-sheet{width:100%;max-width:560px;height:85vh;max-height:720px;display:flex;flex-direction:column;background:#fff;border-radius:20px 20px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.25)}',
    '.sc-sheet-h{display:flex;align-items:center;gap:10px;padding:14px 14px 8px}',
    '.sc-sheet-h b{flex:1;font-size:17px;font-weight:900;color:#0f172a}',
    '.sc-x{border:none;background:#f1f5f9;color:#334155;width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer;font-family:inherit}',
    '.sc-busca{margin:0 14px 8px;padding:11px 12px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;font-family:inherit;outline:none}',
    '.sc-busca:focus{border-color:#7c3aed}',
    '.sc-lista{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 8px;min-height:120px}',
    '.sc-opc{display:flex;align-items:center;gap:10px;width:100%;padding:8px;margin:0 0 4px;border:1.5px solid transparent;border-radius:12px;background:#fff;text-align:left;cursor:pointer;font-family:inherit}',
    '.sc-opc.sel{border-color:#7c3aed;background:#faf5ff}',
    '.sc-opc img,.sc-opc .sc-sinfoto{width:52px;height:52px;flex:0 0 52px;border-radius:10px;object-fit:cover;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:22px}',
    '.sc-opc-tx{flex:1;min-width:0}',
    '.sc-opc-tx b{display:block;font-size:14px;color:#0f172a;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sc-opc-tx span{display:block;font-size:13px;font-weight:800;color:#15803d;margin-top:2px}',
    '.sc-opc-tx em{font-style:normal;font-size:11px;font-weight:700;color:#b45309;margin-left:6px}',
    '.sc-radio{width:22px;height:22px;flex:0 0 22px;border-radius:50%;border:2px solid #cbd5e1;box-sizing:border-box}',
    '.sc-opc.sel .sc-radio{border:7px solid #7c3aed}',
    '.sc-sheet-f{padding:10px 14px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #eef2f7}',
    '.sc-gen{width:100%;padding:14px;border:none;border-radius:14px;background:linear-gradient(110deg,#6d28d9,#a21caf);color:#fff;font-size:15px;font-weight:900;cursor:pointer;font-family:inherit}',
    '.sc-gen:disabled{opacity:.5;cursor:default}',
    '.sc-sheet-err{margin:0 0 8px;font-size:12.5px;color:#b91c1c;line-height:1.4}',
    '.sc-sheet-tip{margin-top:8px;font-size:12px;color:#64748b;text-align:center}'
  ].join('\n');
  (function(){ var s = document.createElement('style'); s.textContent = CSS; (document.head || document.documentElement).appendChild(s); })();

  var ST = { d: null, prods: [], todos: [], pubs: {}, extras: [], cupo: null, cupoEstado: 'cargando',
    archivos: {}, fotoProm: {}, png: {}, pngListo: {}, grupos: null, pidiendo: false, aviso: '', abierto: false,
    sel: null, generando: false, selError: '', borrando: {} };

  // ===== Utilidades =====
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function pesos(n){ n = Math.round(Number(n) || 0); return '$' + n.toLocaleString('es-AR'); }
  function limpio(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function corto(s, n){ s = limpio(s); if(s.length <= n) return s; var c = s.slice(0, n); var i = c.lastIndexOf(' '); return (i > n * 0.6 ? c.slice(0, i) : c) + '…'; }
  function primeraMayus(s){ s = limpio(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function primeraFoto(p){ return String((p && p.foto) || '').split(',')[0].trim(); }
  function fotoUrl(p, w){ var f = primeraFoto(p); if(!f) return ''; if(f.indexOf('http') === 0) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w' + (w || 800); }
  function numLocal(){ return parseInt((ST.d && ST.d.local) || 0, 10) || 0; }
  function sinTildes(s){ s = String(s || '').toLowerCase(); try{ s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }catch(e){} return s; }
  function nombreTienda(){
    var d = ST.d || {}, t = d.tienda || {};
    return limpio(t.titulo || String(d.nombre || '').replace(/^\s*\d+\s*[-–]\s*/, '') || ('Local ' + d.local));
  }
  function claveSesion(){
    var d = ST.d || {};
    if(d.clave) return String(d.clave);
    try{ if(typeof SES !== 'undefined' && SES && SES.clave) return String(SES.clave); }catch(e){}
    return '';
  }

  // Mismo criterio que el servidor: activo, con precio, con foto, sin aviso de la administración y no agotado.
  function publicable(p){
    return String(p.estado || 'ACTIVO').toUpperCase() === 'ACTIVO' &&
      Number(p.precio) > 0 && primeraFoto(p) !== '' && !p.aviso_admin &&
      String(p.stock || '').toUpperCase() !== 'AGOTADO';
  }
  function masBaratos(ps){
    return (ps || []).filter(publicable).sort(function(a, b){
      return (Number(a.precio) - Number(b.precio)) || ((Number(a.orden) || 0) - (Number(b.orden) || 0)) || String(a.id).localeCompare(String(b.id));
    }).slice(0, CANTIDAD);
  }
  // Lo que se ve en el portal: no eliminado, no pausado y con precio (mismo criterio que la tienda).
  function enPortal(p){
    var e = String(p.estado || 'ACTIVO').toUpperCase();
    return e !== 'ELIMINADO' && e !== 'PAUSADO' && Number(p.precio) > 0;
  }
  function productosDelPortal(ps){
    return (ps || []).filter(enPortal).sort(function(a, b){
      return ((Number(a.orden) || 0) - (Number(b.orden) || 0)) || String(a.titulo || '').localeCompare(String(b.titulo || ''));
    });
  }

  // Texto armado acá, sin IA, solo con los datos del producto (se usa mientras carga o si no hay IA).
  function sinContacto(s){
    return limpio(String(s || '')
      .replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|ar|net)\S*/gi, '')
      .replace(/[@#]\w+/g, '')
      .replace(/\+?\d[\d\s().-]{7,}\d/g, '')
      .replace(/whats\s?app|wsp|instagram|facebook/gi, ''));
  }
  function plantilla(p){
    var desc = sinContacto(String(p.descripcion || '').split(/\n/)[0]);
    desc = corto(desc, 220);
    if(desc.length < 12) desc = 'Lo encontrás en nuestro local de la Feria del Litoral. Vení a verlo.';
    else desc = primeraMayus(desc) + (/[.…!?]$/.test(desc) ? '' : '.');
    return { titulo: limpio(p.titulo).toUpperCase(), descripcion: desc, cta: CTA_BASE, ia: false };
  }
  function pubDe(p){
    var x = ST.pubs[String(p.id)];
    return (x && x.ia) ? x : plantilla(p);
  }

  function buscar(id){
    var ps = (ST.d && ST.d.tienda && ST.d.tienda.productos) || [];
    for(var i = 0; i < ps.length; i++){ if(String(ps[i].id) === String(id)) return ps[i]; }
    return null;
  }
  // Una publicación en pantalla: "a<producto>" las 3 automáticas, "e<id>" las generadas a pedido.
  function item(key){
    key = String(key);
    if(key.charAt(0) === 'a'){ var p = buscar(key.slice(1)); return p ? { key: key, p: p, pub: pubDe(p), tipo: 'a' } : null; }
    for(var i = 0; i < ST.extras.length; i++){
      var e = ST.extras[i];
      if('e' + e.id === key){ var q = buscar(e.producto_id); return q ? { key: key, p: q, pub: { titulo: e.titulo, descripcion: e.descripcion, cta: e.cta, palabras: e.palabras, ia: true }, tipo: 'e', ex: e } : null; }
    }
    return null;
  }

  // Texto final: lo de la IA (título, descripción, cierre, palabras clave) + precio, talles y ubicación reales.
  function textoFinal(it){
    var p = it.p, x = it.pub;
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var lineas = ['🔥 ' + x.titulo, '', x.descripcion, ''];
    var talles = limpio(p.talles);
    if(talles) lineas.push('📏 Talles: ' + talles);
    lineas.push('💰 Precio: ' + pesos(precio) + (antes > precio ? ' (antes ' + pesos(antes) + ')' : ''));
    lineas.push('📍 Local ' + numLocal() + ' – ' + nombreTienda().toUpperCase());
    lineas.push('Feria del Litoral');
    lineas.push('');
    lineas.push(x.cta || CTA_BASE);
    if(limpio(x.palabras)){ lineas.push(''); lineas.push('🔎 ' + limpio(x.palabras)); }
    return lineas.join('\n');
  }
  function htmlDeTexto(txt){ return '<div>' + esc(txt).split('\n').join('<br>') + '</div>'; }

  // ===== Copiar / compartir =====
  function copiarTexto(txt){
    return new Promise(function(res){
      function viejo(){
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta);
        ta.select(); try{ ta.setSelectionRange(0, txt.length); }catch(e){}
        var ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
        document.body.removeChild(ta); res(ok);
      }
      try{
        if(navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(txt).then(function(){ res(true); }, viejo); }
        else viejo();
      }catch(e){ viejo(); }
    });
  }

  function aviso(msg){
    var t = document.getElementById('scToast');
    if(!t){ t = document.createElement('div'); t.id = 'scToast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'show';
    clearTimeout(aviso._t); aviso._t = setTimeout(function(){ t.className = ''; }, 3600);
  }

  function nombreArchivo(p, ext){
    var base = sinTildes(p.titulo || 'producto');
    return (base.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'producto') + '.' + ext;
  }
  // Baja la foto original (sin tocarla) para poder compartirla o copiarla junto con el texto.
  function prepararArchivo(p){
    var id = String(p.id);
    if(ST.fotoProm[id]) return ST.fotoProm[id];
    ST.archivos[id] = null;
    var u = fotoUrl(p, 1200);
    if(!u || !window.fetch || !window.File || !window.Promise){ ST.fotoProm[id] = Promise.resolve(null); return ST.fotoProm[id]; }
    ST.fotoProm[id] = fetch(u, { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('foto'); return r.blob(); }).then(function(b){
      var tipo = b.type && b.type.indexOf('image/') === 0 ? b.type : 'image/jpeg';
      var ext = tipo.indexOf('png') > 0 ? 'png' : (tipo.indexOf('webp') > 0 ? 'webp' : 'jpg');
      ST.archivos[id] = new File([b], nombreArchivo(p, ext), { type: tipo });
      return ST.archivos[id];
    }).catch(function(){ ST.archivos[id] = null; return null; });
    return ST.fotoProm[id];
  }
  // El portapapeles solo acepta imágenes PNG: se convierte la foto (en el celular, sin subir nada).
  function aPng(f){
    return new Promise(function(res){
      if(!f) return res(null);
      if(f.type === 'image/png') return res(f);
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function(){
        try{
          var w = img.naturalWidth, h = img.naturalHeight, m = Math.max(w, h);
          if(m > 1600){ w = Math.round(w * 1600 / m); h = Math.round(h * 1600 / m); }
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          c.toBlob(function(b){ URL.revokeObjectURL(url); res(b || null); }, 'image/png');
        }catch(e){ URL.revokeObjectURL(url); res(null); }
      };
      img.onerror = function(){ URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }
  function prepararPng(p){
    var id = String(p.id);
    if(ST.png[id]) return ST.png[id];
    ST.png[id] = prepararArchivo(p).then(aPng).then(function(b){ ST.pngListo[id] = b || null; return b || null; });
    return ST.png[id];
  }
  function puedeCopiarFoto(){
    try{
      if(!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write && window.isSecureContext)) return false;
      if(typeof ClipboardItem.supports === 'function' && !ClipboardItem.supports('image/png')) return false;
      return true;
    }catch(e){ return false; }
  }

  function marcar(btn, txt){ if(!btn) return; var o = btn.innerHTML; btn.innerHTML = txt; setTimeout(function(){ btn.innerHTML = o; }, 1800); }

  function copiarSoloTexto(it, btn, motivo){
    copiarTexto(textoFinal(it)).then(function(ok){
      if(ok){
        aviso(motivo === 'sinfoto' ? 'Se copió solo el texto. La foto guardala con ⬇️ Foto.' : 'Texto copiado ✅');
        marcar(btn, '✅ Texto copiado');
      } else {
        scVer(it.key, true);
        aviso('No se pudo copiar solo: mantené apretado el texto y elegí Copiar.');
      }
    });
  }

  // Archivo de la foto para compartir: la original; si vino en un formato que Facebook puede no aceptar (webp), la versión PNG ya preparada.
  function archivoParaCompartir(p){
    var id = String(p.id), f = ST.archivos[id];
    if(f && /webp/i.test(f.type) && ST.pngListo[id] && window.File) f = new File([ST.pngListo[id]], nombreArchivo(p, 'png'), { type: 'image/png' });
    return (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) ? f : null;
  }

  // Botón Copiar: en el celular hace todo con un toque. Copia el texto y abre el menú de compartir con la foto ya adjunta.
  // Facebook toma la foto como adjunto; el texto se pega en «Escribe algo…» (Facebook no acepta texto escrito de antemano).
  window.scCopiar = function(key, btn){
    var it = item(key); if(!it) return;
    var txt = textoFinal(it), f = archivoParaCompartir(it.p);
    if(f){
      var copiado = copiarTextoYa(txt);
      navigator.share({ files: [f] }).then(function(){}, function(e){
        if(e && e.name === 'AbortError') return;
        aviso(copiado ? 'No se abrió el menú. El texto quedó copiado: guardá la foto con ⬇️ Foto y pegá el texto.' : 'No se abrió el menú. Probá con ⬇️ Foto y Copiar solo el texto.');
      });
      aviso(copiado ? 'Texto copiado. Elegí Facebook y el grupo, y donde se escribe mantené apretado y tocá Pegar.' : 'Elegí Facebook y el grupo. Después volvé y tocá Copiar solo el texto.');
      if(copiado) marcar(btn, '✅ Texto copiado');
      return;
    }
    copiarConPortapapeles(it, btn);
  };

  // Sin menú de compartir (computadora o foto no lista): foto + texto al portapapeles en una sola copia, o solo el texto.
  function copiarConPortapapeles(it, btn){
    var id = String(it.p.id), txt = textoFinal(it);
    if(!puedeCopiarFoto() || !primeraFoto(it.p) || ST.pngListo[id] === null) return copiarSoloTexto(it, btn, 'sinfoto');
    var png = ST.pngListo[id] ? ST.pngListo[id] : prepararPng(it.p).then(function(b){ if(!b) throw new Error('sin foto'); return b; });
    var datos = { 'image/png': png, 'text/plain': new Blob([txt], { type: 'text/plain' }) };
    try{ if(typeof ClipboardItem.supports !== 'function' || ClipboardItem.supports('text/html')) datos['text/html'] = new Blob([htmlDeTexto(txt)], { type: 'text/html' }); }catch(e){}
    var escrito;
    try{ escrito = navigator.clipboard.write([new ClipboardItem(datos)]); }catch(e){ escrito = Promise.reject(e); }
    escrito.then(function(){
      aviso('Copiamos la foto y el texto. Si al pegar aparece solo la foto, tocá Copiar solo el texto y pegalo.');
      marcar(btn, '✅ Copiada');
    }, function(){ copiarSoloTexto(it, btn, 'sinfoto'); });
  }
  window.scCopiarTexto = function(key){ var it = item(key); if(it) copiarSoloTexto(it, null, ''); };

  // Copia de texto inmediata (sin promesas): termina antes de que se abra el menú de compartir,
  // así el texto queda copiado aunque la página pierda el foco.
  function copiarTextoYa(txt){
    var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta);
    ta.select(); try{ ta.setSelectionRange(0, txt.length); }catch(e){}
    var ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
    document.body.removeChild(ta); return ok;
  }

  // Compartir: la foto original va como archivo y el texto queda copiado antes de abrir el menú.
  // Facebook no acepta texto escrito de antemano, así que en Facebook el texto se pega a mano.
  window.scCompartir = function(key){
    var it = item(key); if(!it) return;
    var txt = textoFinal(it);
    var copiado = copiarTextoYa(txt);
    var f = ST.archivos[String(it.p.id)];
    var conFoto = !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
    if(!navigator.share){
      if(!copiado) copiarTexto(txt).then(function(ok){ aviso(ok ? 'Texto copiado. Guardá la foto con ⬇️ Foto y pegá el texto en tu red.' : 'No se pudo copiar: mantené apretado el texto y elegí Copiar.'); if(!ok) scVer(it.key, true); });
      else aviso('Texto copiado. Guardá la foto con ⬇️ Foto y pegá el texto en tu red.');
      return;
    }
    var data = { text: txt };
    if(conFoto) data.files = [f];
    navigator.share(data).then(function(){}, function(e){
      if(e && e.name !== 'AbortError') aviso(copiado ? 'No se abrió el menú. El texto quedó copiado: pegalo en tu red.' : 'No se pudo compartir. Probá con 📋 Copiar.');
    });
    if(conFoto) aviso(copiado ? 'Elegí la app. Si no trae el texto, mantené apretado donde se escribe y tocá Pegar.' : 'Elegí la app. Si no trae el texto, volvé y tocá Copiar solo el texto.');
    else aviso(copiado ? 'El texto quedó copiado. Guardá la foto con ⬇️ Foto y subila junto con el texto.' : 'Guardá la foto con ⬇️ Foto y copiá el texto con Copiar solo el texto.');
  };

  window.scFoto = function(key){
    var it = item(key); if(!it) return;
    var p = it.p, f = ST.archivos[String(p.id)];
    if(f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad|iPod/i.test(navigator.userAgent || '')){
      // En iPhone, "Guardar imagen" está dentro del menú de compartir.
      navigator.share({ files: [f] }).then(function(){}, function(){});
      return;
    }
    if(f && window.URL && URL.createObjectURL){
      var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); if(a.parentNode) a.parentNode.removeChild(a); }, 1500);
      aviso('Foto guardada en tu celular.');
    } else if(fotoUrl(p, 1600)){
      window.open(fotoUrl(p, 1600), '_blank');
      aviso('Mantené apretada la foto y elegí Guardar imagen.');
    } else {
      aviso('Este producto no tiene foto cargada.');
    }
  };

  window.scVer = function(key, abrir){
    var box = document.getElementById('scFull_' + key); if(!box) return;
    var btn = document.getElementById('scVer_' + key);
    var vis = box.style.display === 'block';
    if(vis && !abrir){ box.style.display = 'none'; if(btn) btn.textContent = 'Ver publicación completa ▾'; return; }
    var it = item(key); if(it) box.textContent = textoFinal(it);
    box.style.display = 'block'; if(btn) btn.textContent = 'Ocultar publicación ▴';
  };

  // ===== Panel =====
  function tarjeta(it){
    var p = it.p, x = it.pub, key = esc(it.key), kJs = esc(JSON.stringify(it.key));
    var cargando = it.tipo === 'a' && ST.pidiendo && !(ST.pubs[String(p.id)] && ST.pubs[String(p.id)].ia);
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var badge = cargando ? '<span class="sc-badge sc-badge-gris">⏳ Preparando con IA…</span>'
      : (it.tipo === 'e' ? '<span class="sc-badge">✨ Generada a pedido</span>'
      : (x.ia ? '<span class="sc-badge">✨ Publicación lista con IA</span>' : '<span class="sc-badge sc-badge-gris">✅ Publicación lista</span>'));
    var foto = fotoUrl(p, 400);
    return '<div class="sc-card" id="scCard_' + key + '">' +
      '<div class="sc-top">' +
        (foto ? '<img class="sc-img" src="' + esc(foto) + '" alt="" loading="lazy">' : '<div class="sc-img" style="display:flex;align-items:center;justify-content:center;font-size:30px">📦</div>') +
        '<div class="sc-info">' + badge +
          '<div class="sc-tit">' + esc(x.titulo) + '</div>' +
          '<div class="sc-desc' + (cargando ? ' sc-cargando' : '') + '">' + esc(x.descripcion) + '</div>' +
          '<div class="sc-precio">' + pesos(precio) + (antes > precio ? '<s>' + pesos(antes) + '</s>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<button class="sc-ver" id="scVer_' + key + '" onclick="scVer(' + kJs + ')">Ver publicación completa ▾</button>' +
      '<div class="sc-full" id="scFull_' + key + '"></div>' +
      '<div class="sc-acc">' +
        '<button class="sc-btn sc-btn-cop" onclick="scCopiar(' + kJs + ',this)">📋 Copiar</button>' +
        '<button class="sc-btn sc-btn-sh" onclick="scCompartir(' + kJs + ')">📲 Compartir</button>' +
        '<button class="sc-btn sc-btn-gh" onclick="scFoto(' + kJs + ')">⬇️ Foto</button>' +
        (it.tipo === 'e' ? '<button class="sc-btn sc-btn-del" onclick="scBorrar(' + esc(JSON.stringify(it.ex.id)) + ')"' + (ST.borrando[it.ex.id] ? ' disabled' : '') + ' aria-label="Eliminar">🗑️</button>' : '') +
      '</div>' +
      '<button class="sc-solotxt" onclick="scCopiarTexto(' + kJs + ')">Copiar solo el texto</button>' +
    '</div>';
  }

  // ===== Cupo semanal =====
  function disponibles(){ var c = ST.cupo; return c ? Math.max(0, (Number(c.limite) || 0) - (Number(c.usadas) || 0)) : 0; }
  function fechaRenueva(){
    var c = ST.cupo; if(!c || !c.renueva) return 'el lunes';
    // Argentina no tiene horario de verano: hora local = UTC - 3.
    var t = new Date(c.renueva).getTime(); if(!t) return 'el lunes';
    var f = new Date(t - 3 * 3600000);
    var dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return 'el ' + dias[f.getUTCDay()] + ' ' + f.getUTCDate() + '/' + (f.getUTCMonth() + 1) + ' a las 00:00';
  }
  function textoCupo(){
    var c = ST.cupo, lim = Number(c.limite) || 0, disp = disponibles();
    if(lim <= 0) return 'Esta semana no hay publicaciones con IA disponibles.';
    if(disp <= 0) return 'Utilizaste tus ' + lim + ' publicaciones de esta semana.';
    return 'Tenés ' + disp + ' de ' + lim + ' publicaci' + (lim === 1 ? 'ón disponible' : 'ones disponibles') + ' esta semana.';
  }
  function bloqueCupo(){
    if(ST.cupoEstado === 'cargando') return '<div class="sc-cupo"><div class="sc-cupo-tx">Revisando tus publicaciones disponibles…</div></div>';
    if(!ST.cupo) return '<div class="sc-cupo"><div class="sc-cupo-tx">Las publicaciones a pedido todavía no están activadas.</div></div>';
    var lim = Number(ST.cupo.limite) || 0, usadas = Math.min(lim, Number(ST.cupo.usadas) || 0);
    var ancho = lim > 0 ? Math.round(usadas * 100 / lim) : 100;
    return '<div class="sc-cupo">' +
      '<div class="sc-cupo-tx">' + esc(textoCupo()) + '</div>' +
      '<div class="sc-cupo-bar"><i style="width:' + ancho + '%"></i></div>' +
      '<div class="sc-cupo-ren">Tu cupo se renueva ' + esc(fechaRenueva()) + '.</div>' +
      (disponibles() <= 0 ? '<div class="sc-cupo-fin">' + esc(MSG_LIMITE) + '</div>' : '') +
    '</div>';
  }
  function puedeGenerar(){ return !!ST.cupo && disponibles() > 0 && !ST.generando && ST.todos.length > 0; }

  function extrasVisibles(){
    return ST.extras.map(function(e){ return item('e' + e.id); }).filter(function(it){ return it && enPortal(it.p); });
  }

  function pintarPublicaciones(){
    var cont = document.getElementById('scPubs'); if(!cont) return;
    var d = ST.d || {}, t = d.tienda || {};
    if(!t.autorizado){
      cont.innerHTML = '<div class="sc-vacio">🛍️<b>Primero necesitás tu tienda online</b>Con la tienda activa, acá vas a tener publicaciones listas de tus productos. Pedila a la administración.</div>';
      return;
    }
    if(!ST.todos.length){
      cont.innerHTML = '<div class="sc-vacio">📦<b>Todavía no hay productos para publicar</b>Cargá productos con foto y precio en “Mi tienda online” y acá te aparecen las publicaciones listas.</div>';
      return;
    }
    var abiertos = {};
    Array.prototype.forEach.call(cont.querySelectorAll('.sc-full'), function(b){ if(b.style.display === 'block') abiertos[b.id.slice(7)] = 1; });
    var autos = ST.prods.map(function(p){ return item('a' + p.id); }).filter(Boolean);
    var extras = extrasVisibles();
    cont.innerHTML =
      (autos.length ? '<div class="sc-sub"><span>Tus publicaciones (' + autos.length + ')</span></div>' : '') +
      (ST.aviso ? '<div class="sc-aviso">' + esc(ST.aviso) + '</div>' : '') +
      autos.map(tarjeta).join('') +
      '<button class="sc-nuevas" id="scNuevas" onclick="scNuevas()"' + (puedeGenerar() ? '' : ' disabled') + '>✨ Generar nuevas publicaciones</button>' +
      bloqueCupo() +
      (extras.length ? '<div class="sc-sub" id="scMias"><span>Mis publicaciones generadas (' + extras.length + ')</span></div>' + extras.map(tarjeta).join('') : '');
    Object.keys(abiertos).forEach(function(k){ scVer(k, true); });
  }

  function leerCupo(j){
    if(j && j.extra && typeof j.extra === 'object'){
      ST.cupo = { usadas: j.extra.usadas, limite: j.extra.limite, renueva: j.extra.renueva };
      if(Array.isArray(j.extra.publicaciones)) ST.extras = j.extra.publicaciones;
      ST.cupoEstado = 'listo';
    } else if(j && 'extra' in j){ ST.cupoEstado = 'listo'; }
  }

  function api(cuerpo, ms){
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function(){ if(ctl) ctl.abort(); }, ms || 75000);
    return fetch('/api/publicaciones', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctl ? ctl.signal : undefined
    }).then(function(r){ return r.json(); }).then(function(j){ clearTimeout(t); return j; }, function(){ clearTimeout(t); return null; });
  }

  // Carga las 3 automáticas (solo se escriben con IA si faltan o el producto cambió) y el cupo de la semana.
  function pedir(){
    if(ST.pidiendo) return;
    var local = numLocal(), clave = claveSesion();
    if(!local || !clave || !window.fetch){ ST.cupoEstado = 'listo'; pintarPublicaciones(); return; }
    ST.pidiendo = true; pintarPublicaciones();
    api({ local: local, clave: clave }).then(function(j){
      ST.pidiendo = false;
      if(j && j.ok && Array.isArray(j.items)){
        j.items.forEach(function(it){ if(it && it.ia && it.titulo && it.descripcion) ST.pubs[String(it.producto_id)] = { titulo: it.titulo, descripcion: it.descripcion, cta: it.cta || CTA_BASE, ia: true }; });
      }
      leerCupo(j || {});
      if(ST.cupoEstado === 'cargando') ST.cupoEstado = 'listo';
      extrasVisibles().forEach(function(it){ prepararPng(it.p); });
      if(ST.abierto) pintarPublicaciones();
    });
  }

  // ===== Elegir producto y generar una publicación a pedido =====
  function filaOpcion(p){
    var sel = ST.sel === String(p.id), foto = fotoUrl(p, 160);
    var ago = String(p.stock || '').toUpperCase() === 'AGOTADO';
    return '<button type="button" class="sc-opc' + (sel ? ' sel' : '') + '" onclick="scElegir(' + esc(JSON.stringify(String(p.id))) + ')">' +
      (foto ? '<img src="' + esc(foto) + '" alt="" loading="lazy">' : '<div class="sc-sinfoto">📦</div>') +
      '<div class="sc-opc-tx"><b>' + esc(limpio(p.titulo) || 'Producto sin nombre') + '</b><span>' + pesos(p.precio) + (ago ? '<em>Agotado</em>' : '') + (foto ? '' : '<em>Sin foto</em>') + '</span></div>' +
      '<span class="sc-radio"></span>' +
    '</button>';
  }
  function pintarLista(){
    var l = document.getElementById('scLista'); if(!l) return;
    var q = sinTildes(limpio((document.getElementById('scBusca') || {}).value));
    var ps = ST.todos.filter(function(p){ return !q || sinTildes(p.titulo).indexOf(q) >= 0; });
    l.innerHTML = ps.length ? ps.map(filaOpcion).join('') : '<div class="sc-vacio" style="margin:8px">No encontramos productos con ese nombre.</div>';
  }
  function pintarPie(){
    var f = document.getElementById('scSelPie'); if(!f) return;
    var p = ST.sel ? buscar(ST.sel) : null;
    f.innerHTML = (ST.selError ? '<div class="sc-sheet-err">' + esc(ST.selError) + '</div>' : '') +
      '<button class="sc-gen" id="scGen" onclick="scGenerar()"' + (p && puedeGenerar() ? '' : ' disabled') + '>' +
        (ST.generando ? '⏳ Generando publicación…' : '✨ Generar publicación con IA') + '</button>' +
      '<div class="sc-sheet-tip">' + (ST.cupo ? esc(textoCupo()) : '') + (p || ST.generando ? '' : ' Elegí un producto de la lista.') + '</div>';
  }
  window.scNuevas = function(){
    if(!puedeGenerar()) return;
    var v = document.getElementById('scSel'); if(v) return;
    ST.sel = null; ST.selError = '';
    v = document.createElement('div'); v.id = 'scSel';
    v.innerHTML = '<div class="sc-sheet" role="dialog" aria-label="Elegí un producto">' +
      '<div class="sc-sheet-h"><b>Elegí un producto</b><button class="sc-x" onclick="scCerrarSel()" aria-label="Cerrar">✕</button></div>' +
      '<input class="sc-busca" id="scBusca" type="search" placeholder="Buscar por nombre…" oninput="scFiltrar()" autocomplete="off">' +
      '<div class="sc-lista" id="scLista"></div>' +
      '<div class="sc-sheet-f" id="scSelPie"></div>' +
    '</div>';
    v.addEventListener('click', function(e){ if(e.target === v && !ST.generando) scCerrarSel(); });
    document.body.appendChild(v);
    pintarLista(); pintarPie();
  };
  window.scCerrarSel = function(){ if(ST.generando) return; var v = document.getElementById('scSel'); if(v && v.parentNode) v.parentNode.removeChild(v); };
  window.scFiltrar = function(){ pintarLista(); };
  window.scElegir = function(id){
    if(ST.generando) return;
    ST.sel = String(id); ST.selError = '';
    var p = buscar(id); if(p) prepararPng(p);
    pintarLista(); pintarPie();
  };
  window.scGenerar = function(){
    if(ST.generando || !ST.sel || !puedeGenerar()) return; // evita doble toque
    var local = numLocal(), clave = claveSesion();
    if(!local || !clave){ ST.selError = 'Salí y volvé a entrar a Mi Local para generar publicaciones.'; return pintarPie(); }
    ST.generando = true; ST.selError = ''; pintarPie(); pintarPublicaciones();
    api({ local: local, clave: clave, accion: 'extra_generar', producto_id: ST.sel }, 70000).then(function(j){
      ST.generando = false;
      leerCupo(j || {});
      if(j && j.ok && j.publicacion){
        var ya = ST.extras.some(function(e){ return String(e.id) === String(j.publicacion.id); });
        if(!ya) ST.extras.unshift(j.publicacion);
        scCerrarSel();
        pintarPublicaciones();
        aviso('¡Publicación lista! ✨ Quedó en “Mis publicaciones generadas”.');
        var c = document.getElementById('scCard_e' + j.publicacion.id);
        if(c && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        ST.selError = (j && j.error) || 'No pudimos preparar la publicación ahora. Probá de nuevo. No se descontó tu cupo.';
        pintarPie(); pintarPublicaciones();
      }
    });
  };

  window.scBorrar = function(id){
    if(ST.borrando[id]) return;
    if(!window.confirm('¿Eliminar esta publicación? Eliminarla no devuelve el cupo de la semana.')) return;
    ST.borrando[id] = 1; pintarPublicaciones();
    api({ local: numLocal(), clave: claveSesion(), accion: 'extra_borrar', id: id }, 20000).then(function(j){
      delete ST.borrando[id];
      if(j && j.ok){
        ST.extras = ST.extras.filter(function(e){ return String(e.id) !== String(id); });
        leerCupo(j);
        aviso('Publicación eliminada.');
      } else aviso('No se pudo eliminar ahora. Probá de nuevo.');
      pintarPublicaciones();
    });
  };

  // ===== Grupos de Facebook =====
  // Deja solo enlaces directos a un grupo de Facebook, siempre en www.facebook.com (lo abre la app en iPhone y Android).
  function urlGrupo(u){
    var m = String(u || '').trim().match(/^https?:\/\/(?:www\.|m\.|web\.|mbasic\.)?facebook\.com(\/(?:groups\/[A-Za-z0-9._-]+|share\/g\/[A-Za-z0-9_-]+))\/?(?:[?#].*)?$/i);
    return m ? 'https://www.facebook.com' + m[1] + '/' : '';
  }
  function esAndroid(){ var ua = navigator.userAgent || ''; return /Android/i.test(ua) && !/FBAN|FBAV|FB_IAB|Instagram/i.test(ua); }
  // Botón "Abrir grupo": en Android pide la app de Facebook (si no está, sigue en el navegador);
  // en iPhone el enlace de facebook.com abre la app sola. Un toque por vez para no abrir dos veces.
  window.scGrupo = function(ev, a){
    var ahora = Date.now();
    if(ST.ultGrupo && ahora - ST.ultGrupo < 2500){ if(ev) ev.preventDefault(); return false; }
    ST.ultGrupo = ahora;
    var url = urlGrupo(a && a.getAttribute('href'));
    if(!url){ if(ev) ev.preventDefault(); return false; }
    if(esAndroid()){
      if(ev) ev.preventDefault();
      window.location.href = 'intent://' + url.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
      return false;
    }
    return true;
  };

  function filaGrupo(g){
    var url = urlGrupo(g.url);
    var ico = g.imagen ? '<img class="sc-gico" src="' + esc(g.imagen) + '" alt="" loading="lazy">' : '<div class="sc-gico">👥</div>';
    var sub = g.miembros ? (esc(g.miembros) + ' miembros') : 'Grupo de compra y venta';
    return '<div class="sc-row">' + ico +
      '<div class="sc-rtx"><b>' + esc(g.nombre) + '</b><span>' + sub + '</span></div>' +
      '<a class="sc-btn sc-btn-fb" href="' + esc(url) + '" target="_blank" rel="noopener" onclick="return scGrupo(event,this)">Abrir grupo</a>' +
    '</div>';
  }

  function pintarGrupos(){
    var cont = document.getElementById('scGrupos'); if(!cont) return;
    if(ST.grupos === 'cargando'){ cont.innerHTML = '<div class="sc-fb-vacio">Cargando grupos…</div>'; return; }
    var gs = Array.isArray(ST.grupos) ? ST.grupos : [];
    cont.innerHTML = gs.length ? gs.map(filaGrupo).join('')
      : '<div class="sc-fb-vacio">Todavía no hay grupos cargados. La administración de la Feria los va a sumar pronto. Mientras tanto podés compartir tus publicaciones donde quieras con 📲 Compartir.</div>';
  }

  function grupoValido(g){
    return g && limpio(g.nombre) && g.activo !== false && !!urlGrupo(g.url) &&
      (!g.imagen || /^https:\/\//i.test(g.imagen));
  }

  function cargarGrupos(){
    if(Array.isArray(ST.grupos)){ pintarGrupos(); return; }
    ST.grupos = 'cargando'; pintarGrupos();
    function listo(arr){ ST.grupos = arr || []; pintarGrupos(); }
    try{
      if(typeof _sb === 'undefined') return listo([]);
      _sb.from('portal_config').select('valor').eq('clave', 'grupos_facebook').maybeSingle().then(function(r){
        var out = [];
        try{
          var v = r && r.data && r.data.valor;
          var arr = typeof v === 'string' ? JSON.parse(v) : v;
          if(Array.isArray(arr)){
            out = arr.filter(grupoValido).sort(function(a, b){ return (Number(a.orden) || 0) - (Number(b.orden) || 0); });
          }
        }catch(e){}
        listo(out);
      }, function(){ ST.grupos = null; pintarGrupos(); });
    }catch(e){ listo([]); }
  }

  function cerrarPanel(){
    var v = document.getElementById('scSel'); if(v && v.parentNode) v.parentNode.removeChild(v);
    var ov = document.getElementById('scOverlay'); if(ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.style.overflow = '';
    ST.abierto = false;
  }

  // Volver: si abrimos con historial, el botón atrás del celular también cierra.
  window.scCerrar = function(){
    if(ST.abierto && window.history && history.state && history.state.scPanel){ history.back(); return; }
    cerrarPanel();
  };
  window.addEventListener('popstate', function(){
    if(document.getElementById('scSel') && !ST.generando){ scCerrarSel(); try{ history.pushState({ scPanel: 1 }, ''); }catch(e){} return; }
    if(ST.abierto) cerrarPanel();
  });

  window.scAbrir = function(){
    var d = ST.d; if(!d) return;
    var t = d.tienda || {};
    ST.prods = t.autorizado ? masBaratos(t.productos) : [];
    ST.todos = t.autorizado ? productosDelPortal(t.productos) : [];
    cerrarPanel();
    var ov = document.createElement('div'); ov.id = 'scOverlay';
    ov.innerHTML =
      '<div class="sc-bar">' +
        '<button class="sc-back" onclick="scCerrar()" aria-label="Volver"><b>‹</b> Volver</button>' +
        '<div class="sc-bar-loc"><b>' + esc(nombreTienda()) + '</b><span>Local ' + numLocal() + ' · Feria del Litoral</span></div>' +
      '</div>' +
      '<div class="sc-wrap">' +
        '<div class="sc-head">' +
          '<div class="sc-ia">✨IA</div>' +
          '<div><div class="sc-h1">Tu sección comercial con IA</div>' +
          '<div class="sc-h2">Publicaciones inteligentes, atractivas y efectivas para vender más en redes.</div></div>' +
        '</div>' +
        '<div id="scPubs"></div>' +
        '<div class="sc-fb">' +
          '<div class="sc-fb-head"><div class="sc-flogo">f</div><div><b>Grupos de Facebook para publicar</b><span>Elegí un grupo, abrí Facebook y compartí tu publicación.</span></div></div>' +
          '<div id="scGrupos"></div>' +
        '</div>' +
        '<div class="sc-pie">No publicamos nada por vos: vos elegís dónde y cuándo.</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    ST.abierto = true;
    try{ if(window.history && history.pushState) history.pushState({ scPanel: 1 }, ''); }catch(e){}
    pintarPublicaciones();
    cargarGrupos();
    ST.prods.forEach(prepararPng);
    pedir();
  };

  // Se llama desde mostrar(d), después de armar el contenido: deja el banner arriba de todo.
  window.scBoton = function(d){
    if(!ST.d || String(ST.d.local) !== String(d.local)){
      ST.pubs = {}; ST.archivos = {}; ST.fotoProm = {}; ST.png = {}; ST.pngListo = {}; ST.aviso = '';
      ST.extras = []; ST.cupo = null; ST.cupoEstado = 'cargando';
    }
    ST.d = d;
    var parent = document.getElementById('contenido'); if(!parent) return;
    var b = document.getElementById('scBoton');
    if(!b){ b = document.createElement('div'); b.id = 'scBoton'; }
    b.innerHTML =
      '<button class="sc-cta" onclick="scAbrir()" aria-label="Abrir tu sección comercial con IA">' +
        '<span class="sc-ia">✨IA</span><span class="sc-cta-sep"></span>' +
        '<span class="sc-cta-tx">Tu sección comercial con IA</span>' +
        '<span class="sc-cta-ar">›</span>' +
      '</button>';
    parent.insertBefore(b, parent.firstChild);
  };
})();
