/* Mi Local · "Tu sección comercial"
   Botón arriba de la campaña que abre una pantalla con un texto listo por producto
   (para copiar, compartir con la foto o pegar en Marketplace) y los lugares donde publicarlo.
   Los textos se arman acá mismo con los datos del producto (sin servicios externos).
   Sintaxis ES2017 a propósito (celulares viejos). */
(function(){
  'use strict';

  var PORTAL = 'https://www.feriadellitoral.com.ar';
  var DIRECCION = 'Av. Aristóbulo del Valle 8505, Santa Fe';

  // Grupos sugeridos. Si en portal_config hay una fila clave "grupos_facebook" con un JSON
  // [{"nombre":"...","url":"https://www.facebook.com/groups/...","miembros":"72.000"}], se usa esa lista.
  var GRUPOS_DEFAULT = [
    { nombre: 'La Baulera Santa Fe' },
    { nombre: 'Compra Venta Santa Fe' },
    { nombre: 'Mercado Santa Fe' }
  ];

  var COLORES = [
    { bg: 'linear-gradient(135deg,#eff6ff,#dbeafe)', bd: '#bfdbfe', tit: '#1e3a8a' },
    { bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)', bd: '#fde68a', tit: '#78350f' },
    { bg: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', bd: '#bbf7d0', tit: '#14532d' },
    { bg: 'linear-gradient(135deg,#fdf2f8,#fce7f3)', bd: '#fbcfe8', tit: '#831843' }
  ];

  var CSS = [
    '.sc-cta{display:flex;align-items:center;gap:12px;width:calc(100% - 8px);margin:14px 4px 0;padding:14px 14px 14px 16px;border:none;border-radius:16px;cursor:pointer;font-family:inherit;text-align:left;color:#fff;background:linear-gradient(110deg,#4c1d95 0%,#6d28d9 45%,#a21caf 100%);box-shadow:0 8px 22px rgba(109,40,217,.35)}',
    '.sc-cta:active{transform:scale(.985)}',
    '.sc-cta-ico{font-size:26px;line-height:1}',
    '.sc-cta-sep{width:1px;align-self:stretch;background:rgba(255,255,255,.35)}',
    '.sc-cta-tx{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.sc-cta-tx b{font-size:17px;font-weight:800;line-height:1.2}',
    '.sc-cta-tx small{font-size:12px;opacity:.88;margin-top:2px}',
    '.sc-cta-ar{width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700}',
    '#scOverlay{position:fixed;inset:0;z-index:300;background:#eef1f8;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.sc-wrap{max-width:560px;margin:0 auto;padding:0 12px 40px}',
    '.sc-head{position:relative;display:flex;align-items:center;gap:12px;margin:12px 0 0;padding:18px 48px 18px 16px;border-radius:20px;color:#fff;background:linear-gradient(115deg,#3b0764 0%,#6d28d9 55%,#9333ea 100%);box-shadow:0 0 0 2px #c4b5fd,0 10px 26px rgba(76,29,149,.35)}',
    '.sc-spark{font-size:34px;line-height:1}',
    '.sc-h1{font-size:21px;font-weight:900;line-height:1.15}',
    '.sc-h2{font-size:13px;opacity:.92;margin-top:4px}',
    '.sc-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:50%;border:none;background:rgba(255,255,255,.2);color:#fff;font-size:16px;cursor:pointer}',
    '.sc-pasos{margin:12px 2px 0;padding:11px 13px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;font-size:12.5px;color:#334155;line-height:1.45}',
    '.sc-sub{font-size:12px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.5px;margin:16px 4px 8px}',
    '.sc-card{border:1.5px solid;border-radius:18px;padding:10px;margin-bottom:10px;box-shadow:0 2px 8px rgba(15,23,42,.05)}',
    '.sc-top{display:flex;gap:12px;align-items:stretch}',
    '.sc-img{width:96px;height:110px;flex:0 0 96px;border-radius:12px;object-fit:cover;background:#fff}',
    '.sc-noimg{display:flex;align-items:center;justify-content:center;font-size:30px}',
    '.sc-info{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.sc-tit{font-size:17px;font-weight:900;line-height:1.15}',
    '.sc-baj{font-size:13px;color:#334155;margin-top:3px;flex:1}',
    '.sc-acc{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}',
    '.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:none;border-radius:10px;padding:9px 11px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;text-decoration:none;white-space:nowrap}',
    '.sc-btn-lista{flex:1;background:#ede9fe;color:#5b21b6}',
    '.sc-btn-cop{background:#1d4ed8;color:#fff}',
    '.sc-btn-sh{flex:1;background:#16a34a;color:#fff}',
    '.sc-btn-gh{background:#fff;color:#334155;border:1px solid #cbd5e1}',
    '.sc-btn-fb{background:#1d4ed8;color:#fff;flex:0 0 auto}',
    '.sc-tx{margin-top:10px}',
    '.sc-tx textarea{width:100%;min-height:160px;padding:11px;border:1px solid #cbd5e1;border-radius:12px;font-size:14px;font-family:inherit;line-height:1.45;resize:vertical;background:#fff;color:#0f172a;box-sizing:border-box}',
    '.sc-acc2{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}',
    '.sc-nota{font-size:11px;color:#64748b;margin-top:6px;text-align:center}',
    '.sc-vacio{margin:16px 2px;padding:22px 16px;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;text-align:center;font-size:13px;color:#475569;line-height:1.5}',
    '.sc-vacio b{display:block;font-size:15px;color:#0f172a;margin:6px 0 4px}',
    '.sc-band{display:flex;align-items:center;gap:12px;margin:18px 0 8px;padding:13px 14px;border-radius:16px;color:#fff;background:linear-gradient(110deg,#0f766e,#0d9488)}',
    '.sc-band-fb{background:linear-gradient(110deg,#1e3a8a,#1d4ed8)}',
    '.sc-band b{display:block;font-size:16px;font-weight:900}',
    '.sc-band span{display:block;font-size:12px;opacity:.9;margin-top:2px}',
    '.sc-band-ico{width:42px;height:42px;flex:0 0 42px;border-radius:50%;background:rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;font-size:22px}',
    '.sc-band-f{background:#fff;color:#1d4ed8;font-weight:900;font-size:26px;font-family:Arial,sans-serif}',
    '.sc-row{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:10px 12px;margin-bottom:8px}',
    '.sc-ico{width:44px;height:44px;flex:0 0 44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px}',
    '.sc-ico-fb{background:#dbeafe;color:#1d4ed8;font-weight:900;font-size:24px;font-family:Arial,sans-serif}',
    '.sc-ico-mk{background:#fee2e2}.sc-ico-ig{background:#fce7f3}.sc-ico-ti{background:#ede9fe}',
    '.sc-rtx{flex:1;min-width:0}',
    '.sc-rtx b{display:block;font-size:15px;color:#0f172a;line-height:1.2}',
    '.sc-rtx span{display:block;font-size:12px;color:#64748b;margin-top:2px;overflow-wrap:anywhere}',
    '.sc-row-tienda{margin-top:16px}',
    '.sc-pie{font-size:11px;color:#94a3b8;text-align:center;margin-top:14px}',
    '#scToast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);opacity:0;z-index:400;max-width:90vw;background:#0f172a;color:#fff;padding:11px 16px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.3);transition:all .2s;pointer-events:none;text-align:center}',
    '#scToast.show{opacity:1;transform:translate(-50%,0)}'
  ].join('\n');
  (function(){ var s = document.createElement('style'); s.textContent = CSS; (document.head || document.documentElement).appendChild(s); })();

  var ST = { d: null, prods: [], variante: {}, textos: {}, archivos: {}, grupos: null };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function pesos(n){ n = Math.round(Number(n) || 0); return '$' + n.toLocaleString('es-AR'); }
  function waNum(raw){ var w = String(raw || '').replace(/[^\d]/g, ''); if(!w) return ''; if(w.indexOf('54') !== 0) w = '549' + w; return w; }
  function hash(s){ var h = 0; s = String(s); for(var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  function corto(s, n){ s = String(s || '').replace(/\s+/g, ' ').trim(); if(s.length <= n) return s; var c = s.slice(0, n); var i = c.lastIndexOf(' '); return (i > n * 0.6 ? c.slice(0, i) : c) + '…'; }
  function primeraMayus(s){ s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function fotoUrl(foto, w){ var f = String(foto || '').split(',')[0].trim(); if(!f) return ''; if(f.indexOf('http') === 0) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w' + (w || 800); }
  function urlProducto(local, id){ return PORTAL + '/l/' + parseInt(local, 10) + '/' + encodeURIComponent(String(id)); }
  function hashtag(s){
    var w = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/)[0] || '';
    if(w.length < 4) return '';
    return '#' + w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }

  function visibles(t){
    var ps = (t && t.productos) || [];
    return ps.filter(function(p){
      var est = String(p.estado || 'ACTIVO').toUpperCase();
      return est === 'ACTIVO' && Number(p.precio) > 0 && !p.aviso_admin && String(p.stock || '').toUpperCase() !== 'AGOTADO';
    });
  }

  function nombreTienda(){
    var d = ST.d || {}, t = d.tienda || {};
    return String(t.titulo || String(d.nombre || '').replace(/^\s*\d+\s*[-–]\s*/, '') || ('Local ' + d.local)).trim();
  }

  function esNavidad(){ var h = new Date(); return h.getMonth() === 11 && h.getDate() <= 25; }

  // Frase corta para la tarjeta
  function bajada(p){
    var desc = corto(String(p.descripcion || '').split(/[.\n!]/)[0], 70);
    if(desc.length >= 12) return primeraMayus(desc) + (/[.…!?]$/.test(desc) ? '' : '.');
    var antes = Number(p.precio_antes) || 0, precio = Number(p.precio) || 0;
    if(antes > precio) return 'Antes ' + pesos(antes) + ', ahora ' + pesos(precio) + '.';
    return pesos(precio) + ' · Local ' + ((ST.d && ST.d.local) || '') + ' de la Feria.';
  }

  var APERTURAS = [
    function(p, loc){ return '✨ ¡Nuevo en ' + loc + '!'; },
    function(){ return '🔥 ¡Llegó lo que estabas buscando!'; },
    function(){ return '🛍️ ¿Ya lo viste?'; },
    function(){ return '💥 Imperdible en la Feria del Litoral'; },
    function(){ return '🎁 Ideal para regalar (o regalarte)'; }
  ];
  var CIERRES = [
    'Vení a verlo o pedilo por WhatsApp 🙌',
    '¡Te esperamos en la Feria! 🙌',
    'Consultanos sin compromiso 😉',
    'Stock limitado, ¡no te quedes sin el tuyo! ⚡'
  ];

  function armarTexto(p){
    var d = ST.d || {}, t = d.tienda || {};
    var v = ST.variante[p.id] || 0;
    var base = hash(p.id) + v;
    var loc = nombreTienda();
    var aperturas = APERTURAS.slice();
    if(esNavidad()) aperturas.unshift(function(){ return '🎄 ¡Para esta Navidad!'; });
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var L = [];
    L.push(aperturas[base % aperturas.length](p, loc));
    L.push('');
    L.push('👉 ' + String(p.titulo || '').trim());
    if(p.descripcion) L.push(corto(p.descripcion, 220));
    if(p.talles) L.push('📏 Talles: ' + String(p.talles).trim());
    if(antes > precio){
      var pct = Math.round((1 - precio / antes) * 100);
      L.push('💲 Antes ' + pesos(antes) + ' → AHORA ' + pesos(precio) + (pct >= 5 ? ' (' + pct + '% OFF)' : ''));
    } else {
      L.push('💲 ' + pesos(precio));
    }
    if(String(p.stock || '').toUpperCase() === 'ULTIMAS') L.push('🔥 ¡Últimas unidades!');
    if(t.formas_pago) L.push('💳 ' + corto(String(t.formas_pago).replace(/\s*\n\s*/g, ' · '), 90));
    L.push('');
    L.push('📍 ' + loc + ' · Local ' + d.local + ' de la Feria del Litoral');
    L.push(DIRECCION);
    var wa = waNum(t.whatsapp);
    if(wa) L.push('💬 WhatsApp: https://wa.me/' + wa);
    if(t.instagram) L.push('📸 Instagram: @' + String(t.instagram).replace(/^@/, ''));
    L.push('🛒 Miralo acá: ' + urlProducto(d.local, p.id));
    L.push('');
    L.push(CIERRES[(base >> 2) % CIERRES.length]);
    var tags = ['#SantaFe', '#FeriaDelLitoral'];
    var h = hashtag(p.titulo); if(h && tags.indexOf(h) < 0) tags.push(h);
    if(esNavidad()) tags.push('#Navidad');
    L.push(tags.join(' '));
    return L.join('\n');
  }

  function textoDe(p){ return (ST.textos[p.id] != null) ? ST.textos[p.id] : armarTexto(p); }

  // ===== Copiar / compartir =====
  function copiarTexto(txt){
    return new Promise(function(res){
      function viejo(){
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta);
        ta.select(); ta.setSelectionRange(0, txt.length);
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
    clearTimeout(aviso._t); aviso._t = setTimeout(function(){ t.className = ''; }, 2600);
  }

  function prepararArchivo(p){
    if(ST.archivos[p.id] !== undefined) return;
    ST.archivos[p.id] = null;
    var u = fotoUrl(p.foto, 1200); if(!u || !window.fetch || !window.File) return;
    fetch(u, { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('foto'); return r.blob(); }).then(function(b){
      var tipo = b.type && b.type.indexOf('image/') === 0 ? b.type : 'image/jpeg';
      var ext = tipo.indexOf('png') > 0 ? 'png' : (tipo.indexOf('webp') > 0 ? 'webp' : 'jpg');
      var nom = (String(p.titulo || 'producto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'producto') + '.' + ext;
      ST.archivos[p.id] = new File([b], nom, { type: tipo });
    }).catch(function(){ ST.archivos[p.id] = null; });
  }

  function buscar(id){ for(var i = 0; i < ST.prods.length; i++){ if(String(ST.prods[i].id) === String(id)) return ST.prods[i]; } return null; }

  window.scCopiar = function(id, btn){
    var p = buscar(id); if(!p) return;
    copiarTexto(textoDe(p)).then(function(ok){
      if(ok){
        aviso('Texto copiado. Pegalo en tu publicación 👍');
        if(btn){ var o = btn.innerHTML; btn.innerHTML = '✅ Copiado'; setTimeout(function(){ btn.innerHTML = o; }, 1800); }
      } else {
        scVer(id, true);
        aviso('No pude copiar solo: mantené apretado el texto y elegí Copiar.');
      }
    });
  };

  window.scCompartir = function(id){
    var p = buscar(id); if(!p) return;
    var txt = textoDe(p);
    copiarTexto(txt);
    var f = ST.archivos[p.id];
    var data = { title: String(p.titulo || ''), text: txt };
    if(f && navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f];
    else data.url = urlProducto(ST.d.local, p.id);
    if(navigator.share){
      navigator.share(data).catch(function(e){ if(e && e.name !== 'AbortError') aviso('Texto copiado. Abrí la red y pegalo.'); });
      if(data.files) aviso('Elegí la red. El texto ya está copiado por si no aparece: pegalo.');
    } else {
      aviso('Texto copiado. Descargá la foto y pegá el texto en tu red.');
    }
  };

  window.scFoto = function(id){
    var p = buscar(id); if(!p) return;
    var f = ST.archivos[p.id];
    if(f && window.URL && URL.createObjectURL){
      var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } else {
      window.open(fotoUrl(p.foto, 1600), '_blank');
      aviso('Mantené apretada la foto y elegí Guardar imagen.');
    }
  };

  window.scVer = function(id, abrir){
    var box = document.getElementById('scTx_' + id); if(!box) return;
    var p = buscar(id); if(!p) return;
    var vis = box.style.display !== 'none';
    if(vis && !abrir){ box.style.display = 'none'; return; }
    box.style.display = 'block';
    var ta = box.querySelector('textarea'); ta.value = textoDe(p);
    ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 4) + 'px';
  };

  window.scEditar = function(id, el){ ST.textos[id] = el.value; };

  window.scOtra = function(id){
    var p = buscar(id); if(!p) return;
    ST.variante[id] = (ST.variante[id] || 0) + 1;
    delete ST.textos[id];
    scVer(id, true);
    aviso('Listo, otra versión del texto ✨');
  };

  window.scCerrar = function(){
    var ov = document.getElementById('scOverlay'); if(ov) ov.remove();
    document.body.style.overflow = '';
  };

  function filaGrupo(g){
    var url = g.url || ('https://www.facebook.com/search/groups/?q=' + encodeURIComponent(g.nombre));
    var sub = g.miembros ? ('👥 ' + esc(g.miembros) + ' miembros') : (g.url ? 'Grupo de compra y venta' : 'Lo buscamos en Facebook por vos');
    return '<div class="sc-row">' +
      '<div class="sc-ico sc-ico-fb">f</div>' +
      '<div class="sc-rtx"><b>' + esc(g.nombre) + '</b><span>' + sub + '</span></div>' +
      '<a class="sc-btn sc-btn-fb" href="' + esc(url) + '" target="_blank" rel="noopener">Abrir grupo ↗</a>' +
    '</div>';
  }

  function pintarGrupos(){
    var cont = document.getElementById('scGrupos'); if(!cont) return;
    var gs = (ST.grupos && ST.grupos.length) ? ST.grupos : GRUPOS_DEFAULT;
    cont.innerHTML = gs.map(filaGrupo).join('');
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
          if(Array.isArray(arr)) ST.grupos = arr.filter(function(g){ return g && g.nombre && (!g.url || /^https:\/\/(www\.|m\.)?facebook\.com\//.test(g.url)); });
        }catch(e){}
        pintarGrupos();
      }, pintarGrupos);
    }catch(e){ pintarGrupos(); }
  }

  function tarjeta(p, i){
    var c = COLORES[i % COLORES.length];
    var foto = fotoUrl(p.foto, 400);
    var id = esc(p.id), idJs = esc(JSON.stringify(String(p.id)));
    return '<div class="sc-card" style="background:' + c.bg + ';border-color:' + c.bd + '">' +
      '<div class="sc-top">' +
        (foto ? '<img class="sc-img" src="' + esc(foto) + '" alt="" loading="lazy">' : '<div class="sc-img sc-noimg">🛍️</div>') +
        '<div class="sc-info">' +
          '<div class="sc-tit" style="color:' + c.tit + '">' + esc(p.titulo) + '</div>' +
          '<div class="sc-baj">' + esc(bajada(p)) + '</div>' +
          '<div class="sc-acc">' +
            '<button class="sc-btn sc-btn-lista" onclick="scVer(' + idJs + ')">✨ Ver publicación</button>' +
            '<button class="sc-btn sc-btn-cop" onclick="scCopiar(' + idJs + ',this)">📋 Copiar</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sc-tx" id="scTx_' + id + '" style="display:none">' +
        '<textarea oninput="scEditar(' + idJs + ',this)"></textarea>' +
        '<div class="sc-acc2">' +
          '<button class="sc-btn sc-btn-sh" onclick="scCompartir(' + idJs + ')">📲 Compartir con foto</button>' +
          '<button class="sc-btn sc-btn-gh" onclick="scFoto(' + idJs + ')">⬇️ Foto</button>' +
          '<button class="sc-btn sc-btn-gh" onclick="scOtra(' + idJs + ')">🔄 Otra versión</button>' +
        '</div>' +
        '<div class="sc-nota">Podés cambiar el texto antes de copiarlo.</div>' +
      '</div>' +
    '</div>';
  }

  window.scAbrir = function(){
    var d = ST.d; if(!d) return;
    var t = d.tienda || {};
    ST.prods = (t.autorizado ? visibles(t) : []);
    scCerrar();
    var ov = document.createElement('div'); ov.id = 'scOverlay';
    var cuerpo;
    if(!t.autorizado){
      cuerpo = '<div class="sc-vacio">🛍️<b>Primero necesitás tu tienda online</b>Con la tienda activa, acá vas a tener un texto listo para cada producto. Pedila a la administración.</div>';
    } else if(!ST.prods.length){
      cuerpo = '<div class="sc-vacio">📦<b>Todavía no hay productos para publicar</b>Cargá productos con foto y precio en “Mi tienda online” y acá te aparece el texto listo de cada uno.</div>';
    } else {
      cuerpo = '<div class="sc-sub">Tus productos (' + ST.prods.length + ')</div>' + ST.prods.map(tarjeta).join('');
    }
    var tiendaUrl = PORTAL + '/l/' + parseInt(d.local, 10);
    ov.innerHTML =
      '<div class="sc-wrap">' +
        '<div class="sc-head">' +
          '<button class="sc-x" onclick="scCerrar()" aria-label="Cerrar">✕</button>' +
          '<div class="sc-spark">✨</div>' +
          '<div><div class="sc-h1">Tu sección comercial</div>' +
          '<div class="sc-h2">Publicaciones listas, con foto y precio, para vender más en redes.</div></div>' +
        '</div>' +
        '<div class="sc-pasos"><b>Cómo se usa:</b> 1) Tocá <b>Copiar</b> o <b>Compartir con foto</b>. 2) Abrí Marketplace, tu Instagram o un grupo. 3) Subí la foto y pegá el texto.</div>' +
        cuerpo +
        '<div class="sc-band"><div class="sc-band-ico">🛒</div><div><b>Dónde publicar</b><span>Abrí la red, subí la foto y pegá el texto.</span></div></div>' +
        '<div class="sc-row">' +
          '<div class="sc-ico sc-ico-mk">🏪</div>' +
          '<div class="sc-rtx"><b>Facebook Marketplace</b><span>Publicación nueva: foto, título, precio y pegás el texto.</span></div>' +
          '<a class="sc-btn sc-btn-fb" href="https://www.facebook.com/marketplace/create/item" target="_blank" rel="noopener">Publicar ↗</a>' +
        '</div>' +
        '<div class="sc-row">' +
          '<div class="sc-ico sc-ico-ig">📸</div>' +
          '<div class="sc-rtx"><b>Instagram y estados de WhatsApp</b><span>Usá “Compartir con foto” en el producto y elegí la app.</span></div>' +
        '</div>' +
        '<div class="sc-band sc-band-fb"><div class="sc-band-ico sc-band-f">f</div><div><b>Grupos de Facebook para publicar</b><span>Elegí un grupo, abrí Facebook y compartí tu publicación.</span></div></div>' +
        '<div id="scGrupos"></div>' +
        '<div class="sc-row sc-row-tienda">' +
          '<div class="sc-ico sc-ico-ti">🔗</div>' +
          '<div class="sc-rtx"><b>El link de tu tienda</b><span>' + esc(tiendaUrl.replace('https://', '')) + '</span></div>' +
          '<button class="sc-btn sc-btn-cop" onclick="scCopiarTienda(this)">📋 Copiar</button>' +
        '</div>' +
        '<div class="sc-pie">No publicamos nada por vos: vos elegís dónde y cuándo.</div>' +
      '</div>';
    ov.addEventListener('click', function(e){ if(e.target === ov) scCerrar(); });
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    pintarGrupos(); cargarGrupos();
    ST.prods.slice(0, 40).forEach(prepararArchivo);
  };

  window.scCopiarTienda = function(btn){
    var d = ST.d || {};
    var txt = '🛍️ Mirá todos nuestros productos de ' + nombreTienda() + ' (Local ' + d.local + ', Feria del Litoral): ' + PORTAL + '/l/' + parseInt(d.local, 10);
    copiarTexto(txt).then(function(ok){
      if(ok){ aviso('Link copiado 👍'); if(btn){ var o = btn.innerHTML; btn.innerHTML = '✅ Copiado'; setTimeout(function(){ btn.innerHTML = o; }, 1800); } }
      else aviso(txt);
    });
  };

  // Se llama desde mostrar(d), después de armar el contenido: deja el botón arriba de todo.
  window.scBoton = function(d){
    ST.d = d; ST.textos = {}; ST.variante = ST.variante || {};
    var parent = document.getElementById('contenido'); if(!parent) return;
    var b = document.getElementById('scBoton');
    if(!b){ b = document.createElement('div'); b.id = 'scBoton'; }
    b.innerHTML =
      '<button class="sc-cta" onclick="scAbrir()">' +
        '<span class="sc-cta-ico">✨</span><span class="sc-cta-sep"></span>' +
        '<span class="sc-cta-tx"><b>Tu sección comercial</b><small>Textos listos para Marketplace, redes y grupos</small></span>' +
        '<span class="sc-cta-ar">›</span>' +
      '</button>';
    parent.insertBefore(b, parent.firstChild);
  };
})();
