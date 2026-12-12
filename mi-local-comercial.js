/* Mi Local · "Tu sección comercial con IA"
   Banner violeta arriba de la campaña que abre una pantalla completa con:
   1) publicaciones listas para los 3 productos más baratos que se pueden publicar
      (texto escrito con IA en el servidor, /api/publicaciones; si no hay IA, un texto armado acá)
   2) grupos de Facebook para publicar (los carga la administración en portal_config "grupos_facebook").
   El precio, los talles y la ubicación salen siempre del producto real, nunca de la IA.
   No publica nada solo: el local copia o comparte y elige dónde.
   Sintaxis ES2017 a propósito (celulares viejos). */
(function(){
  'use strict';

  var CANTIDAD = 3;
  var CTA_BASE = '¡Consultanos por disponibilidad y vení a conocernos!';

  // Datos de ejemplo hasta que la administración cargue los grupos reales (hay que verificarlos).
  var GRUPOS_EJEMPLO = [
    { nombre: 'Compra venta Santa Fe' },
    { nombre: 'Ropa Santa Fe' },
    { nombre: 'Feria Santa Fe' }
  ];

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
    '#scToast.show{opacity:1;transform:translate(-50%,0)}'
  ].join('\n');
  (function(){ var s = document.createElement('style'); s.textContent = CSS; (document.head || document.documentElement).appendChild(s); })();

  var ST = { d: null, prods: [], pubs: {}, archivos: {}, grupos: null, pidiendo: false, aviso: '', abierto: false };

  // ===== Utilidades =====
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function pesos(n){ n = Math.round(Number(n) || 0); return '$' + n.toLocaleString('es-AR'); }
  function limpio(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function corto(s, n){ s = limpio(s); if(s.length <= n) return s; var c = s.slice(0, n); var i = c.lastIndexOf(' '); return (i > n * 0.6 ? c.slice(0, i) : c) + '…'; }
  function primeraMayus(s){ s = limpio(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function primeraFoto(p){ return String((p && p.foto) || '').split(',')[0].trim(); }
  function fotoUrl(p, w){ var f = primeraFoto(p); if(!f) return ''; if(f.indexOf('http') === 0) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w' + (w || 800); }
  function numLocal(){ return parseInt((ST.d && ST.d.local) || 0, 10) || 0; }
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

  // Texto final: lo de la IA (título, descripción, cierre) + precio, talles y ubicación reales.
  function textoFinal(p){
    var x = pubDe(p);
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var lineas = ['🔥 ' + x.titulo, '', x.descripcion, ''];
    var talles = limpio(p.talles);
    if(talles) lineas.push('📏 Talles: ' + talles);
    lineas.push('💰 Precio: ' + pesos(precio) + (antes > precio ? ' (antes ' + pesos(antes) + ')' : ''));
    lineas.push('📍 Local ' + numLocal() + ' – ' + nombreTienda().toUpperCase());
    lineas.push('Feria del Litoral');
    lineas.push('');
    lineas.push(x.cta || CTA_BASE);
    return lineas.join('\n');
  }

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
    clearTimeout(aviso._t); aviso._t = setTimeout(function(){ t.className = ''; }, 2800);
  }

  function nombreArchivo(p, ext){
    var base = String(p.titulo || 'producto');
    try{ base = base.normalize('NFD').replace(/[̀-ͯ]/g, ''); }catch(e){}
    return (base.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'producto') + '.' + ext;
  }
  // Baja la foto original (sin tocarla) para poder compartirla junto con el texto.
  function prepararArchivo(p){
    if(ST.archivos[p.id] !== undefined) return;
    ST.archivos[p.id] = null;
    var u = fotoUrl(p, 1200); if(!u || !window.fetch || !window.File) return;
    fetch(u, { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('foto'); return r.blob(); }).then(function(b){
      var tipo = b.type && b.type.indexOf('image/') === 0 ? b.type : 'image/jpeg';
      var ext = tipo.indexOf('png') > 0 ? 'png' : (tipo.indexOf('webp') > 0 ? 'webp' : 'jpg');
      ST.archivos[p.id] = new File([b], nombreArchivo(p, ext), { type: tipo });
    }).catch(function(){ ST.archivos[p.id] = null; });
  }

  function buscar(id){ for(var i = 0; i < ST.prods.length; i++){ if(String(ST.prods[i].id) === String(id)) return ST.prods[i]; } return null; }

  window.scCopiar = function(id, btn){
    var p = buscar(id); if(!p) return;
    copiarTexto(textoFinal(p)).then(function(ok){
      if(ok){
        aviso('¡Publicación copiada correctamente!');
        if(btn){ var o = btn.innerHTML; btn.innerHTML = '✅ Copiada'; setTimeout(function(){ btn.innerHTML = o; }, 1800); }
      } else {
        scVer(id, true);
        aviso('No se pudo copiar solo: mantené apretado el texto y elegí Copiar.');
      }
    });
  };

  window.scCompartir = function(id){
    var p = buscar(id); if(!p) return;
    var txt = textoFinal(p);
    copiarTexto(txt);
    var f = ST.archivos[p.id];
    var data = { text: txt };
    var conFoto = !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
    if(conFoto) data.files = [f];
    if(navigator.share){
      navigator.share(data).then(function(){}, function(e){ if(e && e.name !== 'AbortError') aviso('El texto ya está copiado. Abrí la red y pegalo.'); });
      if(conFoto) aviso('Elegí dónde compartir. El texto también quedó copiado, por si la app no lo pega.');
      else aviso('El texto quedó copiado. Guardá la foto y subila junto con el texto.');
    } else {
      aviso('Publicación copiada. Guardá la foto y pegá el texto en tu red.');
    }
  };

  window.scFoto = function(id){
    var p = buscar(id); if(!p) return;
    var f = ST.archivos[p.id];
    if(f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] }) && /iPhone|iPad|iPod/i.test(navigator.userAgent || '')){
      // En iPhone, "Guardar imagen" está dentro del menú de compartir.
      navigator.share({ files: [f] }).then(function(){}, function(){});
      return;
    }
    if(f && window.URL && URL.createObjectURL){
      var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); if(a.parentNode) a.parentNode.removeChild(a); }, 1500);
      aviso('Foto guardada en tu celular.');
    } else {
      window.open(fotoUrl(p, 1600), '_blank');
      aviso('Mantené apretada la foto y elegí Guardar imagen.');
    }
  };

  window.scVer = function(id, abrir){
    var box = document.getElementById('scFull_' + id); if(!box) return;
    var btn = document.getElementById('scVer_' + id);
    var vis = box.style.display === 'block';
    if(vis && !abrir){ box.style.display = 'none'; if(btn) btn.textContent = 'Ver publicación completa ▾'; return; }
    var p = buscar(id); if(p) box.textContent = textoFinal(p);
    box.style.display = 'block'; if(btn) btn.textContent = 'Ocultar publicación ▴';
  };

  // ===== Panel =====
  function tarjeta(p){
    var x = pubDe(p);
    var cargando = ST.pidiendo && !(ST.pubs[String(p.id)] && ST.pubs[String(p.id)].ia);
    var id = esc(p.id), idJs = esc(JSON.stringify(String(p.id)));
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var badge = cargando ? '<span class="sc-badge sc-badge-gris">⏳ Preparando con IA…</span>'
      : (x.ia ? '<span class="sc-badge">✨ Publicación lista con IA</span>' : '<span class="sc-badge sc-badge-gris">✅ Publicación lista</span>');
    return '<div class="sc-card">' +
      '<div class="sc-top">' +
        '<img class="sc-img" src="' + esc(fotoUrl(p, 400)) + '" alt="" loading="lazy">' +
        '<div class="sc-info">' + badge +
          '<div class="sc-tit">' + esc(x.titulo) + '</div>' +
          '<div class="sc-desc' + (cargando ? ' sc-cargando' : '') + '">' + esc(x.descripcion) + '</div>' +
          '<div class="sc-precio">' + pesos(precio) + (antes > precio ? '<s>' + pesos(antes) + '</s>' : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<button class="sc-ver" id="scVer_' + id + '" onclick="scVer(' + idJs + ')">Ver publicación completa ▾</button>' +
      '<div class="sc-full" id="scFull_' + id + '"></div>' +
      '<div class="sc-acc">' +
        '<button class="sc-btn sc-btn-cop" onclick="scCopiar(' + idJs + ',this)">📋 Copiar</button>' +
        '<button class="sc-btn sc-btn-sh" onclick="scCompartir(' + idJs + ')">📲 Compartir</button>' +
        '<button class="sc-btn sc-btn-gh" onclick="scFoto(' + idJs + ')">⬇️ Foto</button>' +
      '</div>' +
    '</div>';
  }

  function pintarPublicaciones(){
    var cont = document.getElementById('scPubs'); if(!cont) return;
    var d = ST.d || {}, t = d.tienda || {};
    if(!t.autorizado){
      cont.innerHTML = '<div class="sc-vacio">🛍️<b>Primero necesitás tu tienda online</b>Con la tienda activa, acá vas a tener publicaciones listas de tus productos. Pedila a la administración.</div>';
      return;
    }
    if(!ST.prods.length){
      cont.innerHTML = '<div class="sc-vacio">📦<b>Todavía no hay productos para publicar</b>Cargá productos con foto y precio en “Mi tienda online” y acá te aparecen las publicaciones listas.</div>';
      return;
    }
    var abiertos = {};
    ST.prods.forEach(function(p){ var b = document.getElementById('scFull_' + p.id); if(b && b.style.display === 'block') abiertos[p.id] = 1; });
    cont.innerHTML =
      '<div class="sc-sub"><span>Tus publicaciones (' + ST.prods.length + ')</span></div>' +
      (ST.aviso ? '<div class="sc-aviso">' + esc(ST.aviso) + '</div>' : '') +
      ST.prods.map(tarjeta).join('') +
      '<button class="sc-nuevas" id="scNuevas" onclick="scNuevas()"' + (ST.pidiendo ? ' disabled' : '') + '>' +
        (ST.pidiendo ? '⏳ Preparando publicaciones…' : '✨ Generar nuevas publicaciones') + '</button>';
    Object.keys(abiertos).forEach(function(id){ scVer(id, true); });
  }

  function pedir(nuevas){
    if(ST.pidiendo) return;
    var local = numLocal(), clave = claveSesion();
    if(!local || !clave || !ST.prods.length || !window.fetch){
      if(nuevas){ ST.aviso = 'No pudimos preparar publicaciones nuevas ahora. Probá salir y volver a entrar a Mi Local.'; pintarPublicaciones(); }
      return;
    }
    ST.pidiendo = true; ST.aviso = ''; pintarPublicaciones();
    var listo = false;
    var corte = setTimeout(function(){ if(!listo){ listo = true; fin(null); } }, 75000);
    function fin(j){
      clearTimeout(corte);
      ST.pidiendo = false;
      if(j && j.ok && Array.isArray(j.items)){
        j.items.forEach(function(it){ if(it && it.ia && it.titulo && it.descripcion) ST.pubs[String(it.producto_id)] = { titulo: it.titulo, descripcion: it.descripcion, cta: it.cta || CTA_BASE, ia: true }; });
        if(j.aviso){ if(nuevas) ST.aviso = j.aviso; }
        else if(j.sin_ia){ if(nuevas) ST.aviso = 'La escritura con IA todavía no está activada. Mientras tanto tenés estas publicaciones listas con los datos de tus productos.'; }
        else if(nuevas) aviso('¡Listo! Publicaciones nuevas ✨');
      } else if(nuevas){
        ST.aviso = 'No pudimos preparar publicaciones nuevas ahora. Te dejamos las que había.';
      }
      if(ST.abierto) pintarPublicaciones();
    }
    fetch('/api/publicaciones', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ local: local, clave: clave, nuevas: !!nuevas })
    }).then(function(r){ return r.json(); }).then(function(j){ if(!listo){ listo = true; fin(j); } }, function(){ if(!listo){ listo = true; fin(null); } });
  }

  window.scNuevas = function(){ pedir(true); };

  function filaGrupo(g){
    var url = g.url || ('https://www.facebook.com/search/groups/?q=' + encodeURIComponent(g.nombre));
    var ico = g.imagen ? '<img class="sc-gico" src="' + esc(g.imagen) + '" alt="" loading="lazy">' : '<div class="sc-gico">👥</div>';
    var sub = g.url ? (g.miembros ? (esc(g.miembros) + ' miembros') : 'Grupo de compra y venta') : 'Buscar grupos en Facebook';
    return '<div class="sc-row">' + ico +
      '<div class="sc-rtx"><b>' + esc(g.nombre) + '</b><span>' + sub + '</span></div>' +
      '<a class="sc-btn sc-btn-fb" href="' + esc(url) + '" target="_blank" rel="noopener">' + (g.url ? 'Abrir grupo' : 'Buscar') + '</a>' +
    '</div>';
  }

  function pintarGrupos(){
    var cont = document.getElementById('scGrupos'); if(!cont) return;
    var gs = (ST.grupos && ST.grupos.length) ? ST.grupos : GRUPOS_EJEMPLO;
    cont.innerHTML = gs.map(filaGrupo).join('');
  }

  function grupoValido(g){
    return g && limpio(g.nombre) && g.activo !== false &&
      (!g.url || /^https:\/\/(www\.|m\.|web\.)?facebook\.com\//i.test(g.url)) &&
      (!g.imagen || /^https:\/\//i.test(g.imagen));
  }

  function cargarGrupos(){
    if(ST.grupos !== null){ pintarGrupos(); return; }
    ST.grupos = [];
    try{
      if(typeof _sb === 'undefined') return pintarGrupos();
      _sb.from('portal_config').select('valor').eq('clave', 'grupos_facebook').maybeSingle().then(function(r){
        try{
          var v = r && r.data && r.data.valor;
          var arr = typeof v === 'string' ? JSON.parse(v) : v;
          if(Array.isArray(arr)){
            ST.grupos = arr.filter(grupoValido).sort(function(a, b){ return (Number(a.orden) || 0) - (Number(b.orden) || 0); });
          }
        }catch(e){}
        pintarGrupos();
      }, pintarGrupos);
    }catch(e){ pintarGrupos(); }
  }

  function cerrarPanel(){
    var ov = document.getElementById('scOverlay'); if(ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.style.overflow = '';
    ST.abierto = false;
  }

  // Volver: si abrimos con historial, el botón atrás del celular también cierra.
  window.scCerrar = function(){
    if(ST.abierto && window.history && history.state && history.state.scPanel){ history.back(); return; }
    cerrarPanel();
  };
  window.addEventListener('popstate', function(){ if(ST.abierto) cerrarPanel(); });

  window.scAbrir = function(){
    var d = ST.d; if(!d) return;
    var t = d.tienda || {};
    ST.prods = t.autorizado ? masBaratos(t.productos) : [];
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
    pintarGrupos(); cargarGrupos();
    ST.prods.forEach(prepararArchivo);
    pedir(false);
  };

  // Se llama desde mostrar(d), después de armar el contenido: deja el banner arriba de todo.
  window.scBoton = function(d){
    if(!ST.d || String(ST.d.local) !== String(d.local)){ ST.pubs = {}; ST.archivos = {}; ST.aviso = ''; }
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
