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
    '.sc-btn-pub{background:linear-gradient(110deg,#6d28d9,#a21caf);color:#fff;font-size:15px;padding:13px 8px;box-shadow:0 6px 16px rgba(109,40,217,.3)}',
    '.sc-acc4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}',
    '.sc-mini{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;padding:7px 2px;border:1px solid #e2e8f0;border-radius:11px;background:#f8fafc;color:#334155;font-size:11.5px;font-weight:800;line-height:1.15;text-align:center;cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent}',
    '.sc-mini i{font-style:normal;font-size:17px;line-height:1}',
    '.sc-mini-sh{background:#f0fdf4;border-color:#bbf7d0;color:#15803d}',
    '.sc-ig{display:flex;align-items:center;gap:6px;margin-top:6px;padding:6px;border-radius:13px;background:#fdf2f8;border:1px solid #fbcfe8}',
    '.sc-ig-t{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;width:58px;font-size:10.5px;font-weight:800;color:#9d174d;line-height:1.1;text-align:center}',
    '.sc-ig-t i{font-style:normal;font-size:20px;line-height:1;margin-bottom:2px}',
    '.sc-btn-ig{background:linear-gradient(45deg,#f58529 0%,#dd2a7b 45%,#8134af 80%,#515bd4 100%);color:#fff;padding:11px 4px;font-size:13.5px}',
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
    '.sc-row-mk{background:#f0f9ff}',
    '.sc-row-mk .sc-rtx b{color:#1d4ed8;font-weight:900}',
    '.sc-gico-mk{background:#1d4ed8;color:#fff}',
    '.sc-btn-fb{flex:0 0 auto;background:#1d4ed8;color:#fff;padding:10px 12px}',
    '.sc-pie{font-size:11px;color:#94a3b8;text-align:center;margin-top:14px;line-height:1.4}',
    '.sc-guia{margin:10px 0 0;background:#fff;border:1px solid #e9d5ff;border-radius:16px;overflow:hidden}',
    '.sc-guia summary{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;font-size:14.5px;font-weight:800;color:#5b21b6;cursor:pointer;list-style:none;-webkit-tap-highlight-color:transparent}',
    '.sc-guia summary::-webkit-details-marker{display:none}',
    '.sc-guia summary i{font-style:normal;font-size:12px;font-weight:700;color:#7c3aed}',
    '.sc-guia[open] summary i.sc-g-ver,.sc-guia:not([open]) summary i.sc-g-ocu{display:none}',
    '.sc-guia-c{padding:2px 16px 16px;font-size:14px;line-height:1.5;color:#334155;border-top:1px solid #f3e8ff}',
    '.sc-guia-c h3{margin:16px 0 6px;font-size:15.5px;font-weight:900;color:#0f172a;line-height:1.3}',
    '.sc-guia-c h3:first-child{margin-top:14px}',
    '.sc-guia-c p{margin:6px 0}',
    '.sc-guia-c ol{margin:6px 0;padding-left:22px}',
    '.sc-guia-c li{margin:3px 0}',
    '.sc-guia-c .sc-g-rec{margin-top:8px;padding:9px 11px;border-radius:10px;background:#faf5ff;color:#5b21b6;font-size:13px}',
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
    '.sc-sheet-tip{margin-top:8px;font-size:12px;color:#64748b;text-align:center}',
    '#scHist{position:fixed;top:0;right:0;bottom:0;left:0;z-index:360;background:rgba(10,7,14,.9);display:flex;align-items:center;justify-content:center;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.sc-hv-box{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;gap:12px;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}',
    '.sc-hv-top{width:100%;display:flex;align-items:center;justify-content:space-between;color:#fff;font-size:16px}',
    '.sc-hv-x{background:rgba(255,255,255,.14);color:#fff}',
    '.sc-hv-prev{position:relative;height:58vh;width:32.6vh;max-width:100%;border-radius:16px;overflow:hidden;background:#140e18;box-shadow:0 12px 40px rgba(0,0,0,.5)}',
    '.sc-hv-prev.sc-hv-feed{width:46.4vh}',
    '@supports (aspect-ratio:1/1){.sc-hv-prev.sc-hv-feed{height:auto;aspect-ratio:4/5}}',
    '.sc-hv-prev img{display:block;width:100%;height:100%;object-fit:cover;visibility:hidden}',
    '.sc-hv-load{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;color:#fff;font-size:13px;font-weight:700}',
    '.sc-hv-est{display:flex;gap:6px;width:100%}',
    '.sc-hv-op{flex:1;min-width:0;padding:10px 4px;border-radius:12px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-size:12.5px;font-weight:800;line-height:1.15;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.sc-hv-op small{display:block;margin-top:3px;font-size:10.5px;font-weight:600;opacity:.7}',
    '.sc-hv-op.sel{border-color:#e80b5e;background:rgba(232,11,94,.24)}',
    '.sc-hv-share{width:100%;flex:none;padding:14px 8px;font-size:15px}',
    '.sc-hv-tip{font-size:11.5px;color:rgba(255,255,255,.6);text-align:center}'
  ].join('\n');
  (function(){ var s = document.createElement('style'); s.textContent = CSS; (document.head || document.documentElement).appendChild(s); })();

  var ST = { d: null, prods: [], todos: [], pubs: {}, extras: [], cupo: null, cupoEstado: 'cargando',
    archivos: {}, fotoProm: {}, imgs: {}, ads: {}, ig: {}, logo: null, fuentes: null, ultimaVerif: null, grupos: null, pidiendo: false, aviso: '', abierto: false,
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

  // Partes de la publicación: lo de la IA (título, descripción, cierre, palabras clave) + precio, talles y ubicación reales.
  // El texto para copiar y la imagen publicitaria salen de estas mismas partes, así nunca dicen cosas distintas.
  function partes(it){
    var p = it.p, x = it.pub;
    var precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var talles = limpio(p.talles), pal = limpio(x.palabras);
    return {
      titulo: '🔥 ' + x.titulo,
      descripcion: String(x.descripcion == null ? '' : x.descripcion),
      talles: talles ? '📏 Talles: ' + talles : '',
      precioRotulo: '💰 Precio:',
      precio: pesos(precio),
      antes: antes > precio ? '(antes ' + pesos(antes) + ')' : '',
      local: '📍 Local ' + numLocal() + ' – ' + nombreTienda().toUpperCase(),
      feria: 'Feria del Litoral',
      cta: x.cta || CTA_BASE,
      palabras: pal ? '🔎 ' + pal : ''
    };
  }
  function textoFinal(it){
    var t = partes(it);
    var lineas = [t.titulo, '', t.descripcion, ''];
    if(t.talles) lineas.push(t.talles);
    lineas.push(t.precioRotulo + ' ' + t.precio + (t.antes ? ' ' + t.antes : ''));
    lineas.push(t.local);
    lineas.push(t.feria);
    lineas.push('');
    lineas.push(t.cta);
    if(t.palabras){ lineas.push(''); lineas.push(t.palabras); }
    return lineas.join('\n');
  }

  // ===== Utilidades de copia =====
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
    clearTimeout(aviso._t); aviso._t = setTimeout(function(){ t.className = ''; }, 3800);
  }

  function slug(s){ return sinTildes(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function nombreArchivo(p, ext){ return (slug(p.titulo || 'producto') || 'producto') + '.' + ext; }
  function nombreAnuncio(it){
    return ['local' + numLocal(), slug(nombreTienda()), slug(it.p.titulo || 'producto')].filter(Boolean).join('-').slice(0, 90) + '.png';
  }
  function claveFoto(p){ return String(p.id) + '|' + primeraFoto(p); }
  // Baja la foto original (sin tocarla) para la imagen publicitaria y para «Foto original».
  function prepararArchivo(p){
    var id = claveFoto(p);
    if(ST.fotoProm[id]) return ST.fotoProm[id];
    ST.archivos[id] = null;
    var u = fotoUrl(p, 1200);
    if(!u || !window.fetch || !window.File || !window.Promise){ ST.fotoProm[id] = Promise.resolve(null); return ST.fotoProm[id]; }
    ST.fotoProm[id] = fetch(u, { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('foto'); return r.blob(); }).then(function(b){
      var tipo = b.type && b.type.indexOf('image/') === 0 ? b.type : 'image/jpeg';
      var ext = tipo.indexOf('png') > 0 ? 'png' : (tipo.indexOf('webp') > 0 ? 'webp' : 'jpg');
      ST.archivos[id] = new File([b], nombreArchivo(p, ext), { type: tipo });
      return ST.archivos[id];
    }).catch(function(){ ST.archivos[id] = null; delete ST.fotoProm[id]; return null; });
    return ST.fotoProm[id];
  }
  function puedeCopiarImagen(){
    try{
      if(!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write && window.isSecureContext)) return false;
      if(typeof ClipboardItem.supports === 'function' && !ClipboardItem.supports('image/png')) return false;
      return true;
    }catch(e){ return false; }
  }
  function esIphone(){ return /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

  function marcar(btn, html){ if(!btn) return; if(!btn._orig) btn._orig = btn.innerHTML; btn.innerHTML = html; clearTimeout(btn._t); btn._t = setTimeout(function(){ btn.innerHTML = btn._orig; btn._orig = null; }, 2000); }
  function esMini(btn){ return !!(btn && /sc-mini/.test(btn.className)); }

  function copiarSoloTexto(it, btn){
    copiarTexto(textoFinal(it)).then(function(ok){
      if(ok){
        aviso('Texto copiado ✅');
        marcar(btn, esMini(btn) ? '<i>✅</i>Copiado' : '✅ Texto copiado');
      } else {
        scVer(it.key, true);
        aviso('No se pudo copiar solo: mantené apretado el texto y elegí Copiar.');
      }
    });
  }

  // ===== Imagen publicitaria =====
  // Se arma en el mismo celular con canvas, con la foto original y exactamente las mismas partes del texto.
  // No usa IA, no llama al servidor y no descuenta cupo. No se muestra en pantalla: se copia, se descarga o se comparte.
  var PLANTILLA_V = 1;
  var FUENTE = '"Inter",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var FUENTE_PRECIO = '"Bebas Neue",' + FUENTE;
  var ANCHO = 1080, ALTO_MIN = 1350, MARGEN = 56, MAX_PIXELES = 16000000;
  // De más grande a más chico: se usa el primero que entra en 1080 × 1350; si ninguno entra, el último y la imagen crece hacia abajo.
  var DISENOS = [
    { tit: 66, desc: 40, cta: 42, precio: 136, foto: 1000 },
    { tit: 62, desc: 38, cta: 40, precio: 128, foto: 920 },
    { tit: 60, desc: 37, cta: 39, precio: 124, foto: 840 },
    { tit: 58, desc: 36, cta: 38, precio: 120, foto: 760 },
    { tit: 56, desc: 35, cta: 37, precio: 116, foto: 700 },
    { tit: 54, desc: 34, cta: 36, precio: 112, foto: 640 },
    { tit: 54, desc: 34, cta: 36, precio: 108, foto: 600 }
  ];

  function fuente(peso, tam, fam){ return peso + ' ' + tam + 'px ' + (fam || FUENTE); }
  function grafemas(s){
    try{ if(window.Intl && Intl.Segmenter){ var sg = new Intl.Segmenter('es', { granularity: 'grapheme' }); return Array.from(sg.segment(s), function(x){ return x.segment; }); } }catch(e){}
    return Array.from(s);
  }
  // Corta el texto en renglones sin perder nada: respeta los saltos de línea y solo parte una palabra si no entra sola en el renglón.
  function renglones(ctx, texto, ancho){
    var out = [];
    String(texto == null ? '' : texto).replace(/\r/g, '').split('\n').forEach(function(par){
      var pals = par.split(/[ \t]+/).filter(function(w){ return w !== ''; });
      if(!pals.length){ out.push(''); return; }
      var cur = '';
      pals.forEach(function(w){
        var prueba = cur ? cur + ' ' + w : w;
        if(ctx.measureText(prueba).width <= ancho){ cur = prueba; return; }
        if(cur){ out.push(cur); cur = ''; }
        if(ctx.measureText(w).width <= ancho){ cur = w; return; }
        grafemas(w).forEach(function(g){
          if(cur && ctx.measureText(cur + g).width > ancho){ out.push(cur); cur = g; } else cur += g;
        });
      });
      if(cur) out.push(cur);
    });
    return out;
  }
  function caja(ctx, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Arma la pieza. Con dib=false solo mide y devuelve el alto; con dib=true dibuja y anota en log cada texto que escribió.
  function componer(ctx, d, c, dib, log){
    var W = ANCHO, M = MARGEN, CW = W - 2 * M, g = c.gap, t = d.t, y, lh, i;
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    function anotar(parte, s){ if(log) log[parte] = (log[parte] || '') + s; }
    function escribir(parte, s, x, yy){ if(dib) ctx.fillText(s, x, yy); anotar(parte, s); }

    if(dib){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, c.alto); }

    // Encabezado: logo (o número del local), nombre del local, número y Feria del Litoral.
    var L = 104, xT = M + L + 28, wT = W - xT - M;
    ctx.font = fuente(700, 46);
    var nl = renglones(ctx, d.nombre, wT);
    var hT = nl.length * 56 + 8 + 36, HH = Math.max(L + 56, hT + 56);
    if(dib){
      var gr = ctx.createLinearGradient(0, 0, W, HH);
      gr.addColorStop(0, '#3b0764'); gr.addColorStop(0.55, '#6d28d9'); gr.addColorStop(1, '#a21caf');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, HH);
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.beginPath(); ctx.arc(W - 70, 10, 170, 0, 2 * Math.PI); ctx.fill();
      ctx.beginPath(); ctx.arc(W - 250, HH + 40, 90, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, HH, W, 8);
      var lx = M, ly = (HH - L) / 2;
      ctx.save();
      ctx.beginPath(); ctx.arc(lx + L / 2, ly + L / 2, L / 2, 0, 2 * Math.PI); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
      if(d.logo){
        var la = (d.logo.naturalWidth || 1) / (d.logo.naturalHeight || 1), lw = L - 14, lh2 = L - 14;
        if(la > 1) lh2 = lw / la; else lw = lh2 * la;
        ctx.drawImage(d.logo, lx + (L - lw) / 2, ly + (L - lh2) / 2, lw, lh2);
      } else {
        ctx.fillStyle = '#6d28d9'; ctx.font = fuente(400, 62, FUENTE_PRECIO); ctx.textAlign = 'center';
        ctx.fillText(String(d.local), lx + L / 2, ly + (L - 62) / 2 + 4); ctx.textAlign = 'left';
      }
      ctx.restore();
      var ty = (HH - hT) / 2;
      ctx.fillStyle = '#ffffff'; ctx.font = fuente(700, 46);
      for(i = 0; i < nl.length; i++) ctx.fillText(nl[i], xT, ty + i * 56 + 4);
      ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.font = fuente(500, 28);
      ctx.fillText('Local ' + d.local + ' · Feria del Litoral', xT, ty + nl.length * 56 + 8);
    }
    y = HH + 8 + g;

    // Foto original: entera, sin recortar ni deformar, solo se ajusta el tamaño.
    var a = (d.img.naturalWidth || 1) / (d.img.naturalHeight || 1);
    var ph = Math.min(c.foto, CW / a), pw = ph * a, px = (W - pw) / 2;
    if(dib){
      ctx.save(); ctx.shadowColor = 'rgba(15,23,42,.22)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
      caja(ctx, px, y, pw, ph, 16); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
      ctx.save(); caja(ctx, px, y, pw, ph, 16); ctx.clip();
      ctx.imageSmoothingEnabled = true; try{ ctx.imageSmoothingQuality = 'high'; }catch(e){}
      ctx.drawImage(d.img, px, y, pw, ph); ctx.restore();
    }
    y += ph + g;

    // Título
    ctx.font = fuente(700, c.tit); ctx.fillStyle = '#111827';
    lh = Math.round(c.tit * 1.2);
    var tl = renglones(ctx, t.titulo, CW);
    for(i = 0; i < tl.length; i++) escribir('titulo', tl[i], M, y + i * lh + (lh - c.tit) / 2);
    y += tl.length * lh + Math.round(g * 0.45);

    // Descripción completa, con sus párrafos
    ctx.font = fuente(400, c.desc); ctx.fillStyle = '#334155';
    lh = Math.round(c.desc * 1.45);
    renglones(ctx, t.descripcion, CW).forEach(function(s){
      if(!s){ y += Math.round(lh * 0.5); return; }
      escribir('descripcion', s, M, y + (lh - c.desc) / 2); y += lh;
    });
    y += Math.round(g * 0.7);

    // Talles
    if(t.talles){
      var ts = c.desc - 2; ctx.font = fuente(600, ts); lh = Math.round(ts * 1.4);
      var tal = renglones(ctx, t.talles, CW - 56), th = tal.length * lh + 36;
      if(dib){ caja(ctx, M, y, CW, th, 22); ctx.fillStyle = '#f3e8ff'; ctx.fill(); ctx.fillStyle = '#5b21b6'; ctx.font = fuente(600, ts); }
      for(i = 0; i < tal.length; i++) escribir('talles', tal[i], M + 28, y + 18 + i * lh + (lh - ts) / 2);
      y += th + Math.round(g * 0.7);
    }

    // Precio destacado
    var ps = c.precio, plh = Math.round(ps * 1.02);
    ctx.font = fuente(400, ps, FUENTE_PRECIO);
    var pl = renglones(ctx, t.precio, CW - 64), pwid = 0;
    pl.forEach(function(s){ pwid = Math.max(pwid, ctx.measureText(s).width); });
    ctx.font = fuente(600, 34);
    var aw = t.antes ? ctx.measureText(t.antes).width : 0;
    var alLado = !!t.antes && pl.length === 1 && pwid + 28 + aw <= CW - 64;
    var al = (t.antes && !alLado) ? renglones(ctx, t.antes, CW - 64) : [];
    var bh = 28 + 40 + pl.length * plh + al.length * 46 + 22;
    if(dib){
      caja(ctx, M, y, CW, bh, 26); ctx.fillStyle = '#f0fdf4'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#bbf7d0'; ctx.stroke();
      caja(ctx, M, y, 12, bh, 6); ctx.fillStyle = '#16a34a'; ctx.fill();
    }
    ctx.font = fuente(600, 30); ctx.fillStyle = '#166534';
    escribir('precio', t.precioRotulo, M + 32, y + 28);
    ctx.font = fuente(400, ps, FUENTE_PRECIO); ctx.fillStyle = '#15803d';
    for(i = 0; i < pl.length; i++) escribir('precio', pl[i], M + 32, y + 68 + i * plh);
    if(t.antes){
      ctx.font = fuente(600, 34); ctx.fillStyle = '#64748b';
      var tachar = function(s, x, yy){
        if(!dib) return;
        var w = ctx.measureText(s).width; ctx.fillRect(x, yy + 19, w, 3);
      };
      if(alLado){
        var ay = y + 68 + plh - 52;
        escribir('precio', t.antes, M + 32 + pwid + 28, ay); tachar(t.antes, M + 32 + pwid + 28, ay);
      } else {
        for(i = 0; i < al.length; i++){
          var by = y + 68 + pl.length * plh + i * 46;
          escribir('precio', al[i], M + 32, by); tachar(al[i], M + 32, by);
        }
      }
    }
    y += bh + g;

    // Llamada a la acción
    ctx.font = fuente(700, c.cta); lh = Math.round(c.cta * 1.3);
    var cl = renglones(ctx, t.cta, CW - 80), ch = cl.length * lh + 64;
    if(dib){
      var gc = ctx.createLinearGradient(M, 0, M + CW, 0);
      gc.addColorStop(0, '#6d28d9'); gc.addColorStop(1, '#a21caf');
      ctx.save(); ctx.shadowColor = 'rgba(109,40,217,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      caja(ctx, M, y, CW, ch, 28); ctx.fillStyle = gc; ctx.fill(); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.font = fuente(700, c.cta);
    }
    for(i = 0; i < cl.length; i++){
      var cw = ctx.measureText(cl[i]).width;
      escribir('cta', cl[i], M + (CW - cw) / 2, y + 32 + i * lh + (lh - c.cta) / 2);
    }
    y += ch + Math.round(g * 0.7);

    // Palabras clave
    if(t.palabras){
      ctx.font = fuente(500, 27); ctx.fillStyle = '#64748b'; lh = 38;
      var kl = renglones(ctx, t.palabras, CW);
      for(i = 0; i < kl.length; i++) escribir('palabras', kl[i], M, y + i * lh + 5);
      y += kl.length * lh + Math.round(g * 0.7);
    }

    y += c.extra || 0;

    // Pie: local y Feria del Litoral (en un renglón si entran, si no uno abajo del otro)
    ctx.font = fuente(600, 28); var fw = ctx.measureText(t.feria).width;
    ctx.font = fuente(700, 34);
    var fl = renglones(ctx, t.local, CW), juntos = fl.length === 1 && ctx.measureText(fl[0]).width + 40 + fw <= CW;
    var fh = 34 + fl.length * 46 + (juntos ? 0 : 42) + 30;
    if(dib){ ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, y, W, fh); ctx.fillStyle = '#facc15'; ctx.fillRect(0, y, W, 6); ctx.fillStyle = '#ffffff'; ctx.font = fuente(700, 34); }
    for(i = 0; i < fl.length; i++) escribir('local', fl[i], M, y + 34 + i * 46 + 5);
    ctx.font = fuente(600, 28); ctx.fillStyle = '#c4b5fd';
    escribir('feria', t.feria, juntos ? W - M - fw : M, juntos ? y + 34 + 10 : y + 34 + fl.length * 46 + 6);
    y += fh;
    return Math.ceil(y);
  }

  function elegirDiseno(ctx, d){
    var c = null, h = 0, i;
    for(i = 0; i < DISENOS.length; i++){
      c = Object.assign({ gap: 40, extra: 0, alto: 0 }, DISENOS[i]);
      h = componer(ctx, d, c, false);
      if(h <= ALTO_MIN) break;
    }
    if(h > ALTO_MIN){ c.alto = h; return c; }
    // Sobra lugar: un poco más de aire entre bloques y el resto antes del pie.
    c.gap = 40 + Math.min(30, (ALTO_MIN - h) / 6);
    h = componer(ctx, d, c, false);
    c.extra = Math.max(0, ALTO_MIN - h);
    c.alto = ALTO_MIN;
    return c;
  }

  function sinEsp(s){ return String(s || '').replace(/\s+/g, ''); }
  // Control final: cada parte del texto tiene que estar entera en la imagen. Si falta algo, no se entrega la imagen.
  function verificar(log, t){
    var f = [];
    ['titulo', 'descripcion', 'talles', 'cta', 'palabras', 'local', 'feria'].forEach(function(k){ if(sinEsp(log[k]) !== sinEsp(t[k])) f.push(k); });
    if(sinEsp(log.precio) !== sinEsp(t.precioRotulo + t.precio + t.antes)) f.push('precio');
    return f;
  }

  function dibujarAnuncio(t, img, logo){
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    if(!ctx) return Promise.reject(new Error('canvas'));
    cv.width = ANCHO; cv.height = 10;
    var d = { t: t, img: img, logo: logo, nombre: nombreTienda(), local: numLocal() };
    var c = elegirDiseno(ctx, d);
    var esc2 = ANCHO * c.alto > MAX_PIXELES ? Math.sqrt(MAX_PIXELES / (ANCHO * c.alto)) : 1;
    cv.width = Math.floor(ANCHO * esc2); cv.height = Math.floor(c.alto * esc2);
    ctx = cv.getContext('2d'); ctx.setTransform(esc2, 0, 0, esc2, 0, 0);
    var log = {};
    componer(ctx, d, c, true, log);
    var fallas = verificar(log, t);
    var diag = { fallas: fallas, ancho: cv.width, alto: cv.height, foto: Math.round(Math.min(c.foto, (ANCHO - 2 * MARGEN) * (img.naturalHeight || 1) / (img.naturalWidth || 1))) };
    ST.ultimaVerif = diag;
    if(fallas.length){ cv.width = cv.height = 0; return Promise.reject(new Error('incompleta')); }
    return new Promise(function(res, rej){
      cv.toBlob(function(b){ cv.width = 0; cv.height = 0; if(b){ try{ b.diag = diag; }catch(e){} res(b); } else rej(new Error('png')); }, 'image/png');
    });
  }

  function imagenDe(blob){
    return new Promise(function(res){
      if(!blob || !window.URL) return res(null);
      var u = URL.createObjectURL(blob), im = new Image();
      im.onload = function(){ res(im); };
      im.onerror = function(){ URL.revokeObjectURL(u); res(null); };
      im.src = u;
    });
  }
  function precargarImg(p){
    var id = claveFoto(p);
    if(ST.imgs[id]) return ST.imgs[id];
    ST.imgs[id] = prepararArchivo(p).then(imagenDe).then(function(im){ if(!im) delete ST.imgs[id]; return im; });
    return ST.imgs[id];
  }
  function urlLogo(){
    var t = (ST.d && ST.d.tienda) || {};
    var u = String(t.logo || (t.config && t.config.logo_url) || '').trim();
    return /^https:\/\//i.test(u) ? u : '';
  }
  function cargarLogo(){
    var u = urlLogo();
    if(ST.logo && ST.logo.u === u) return ST.logo.prom;
    var prom = (!u || !window.fetch) ? Promise.resolve(null)
      : fetch(u, { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('logo'); return r.blob(); }).then(imagenDe).catch(function(){ return null; });
    ST.logo = { u: u, prom: prom };
    return prom;
  }
  function fuentesListas(){
    if(ST.fuentes) return ST.fuentes;
    var f = document.fonts;
    if(!f || !f.load){ ST.fuentes = Promise.resolve(); return ST.fuentes; }
    var cargar = Promise.all(['400 40px Inter', '500 28px Inter', '600 30px Inter', '700 60px Inter', '800 50px Inter', '900 100px Inter', '400 120px "Bebas Neue"'].map(function(x){ return f.load(x).then(null, function(){}); }));
    ST.fuentes = Promise.race([cargar, new Promise(function(r){ setTimeout(r, 2500); })]);
    return ST.fuentes;
  }

  // Una imagen por publicación y por versión: si cambia la foto, el texto, el precio, el local o la plantilla, se arma de nuevo.
  function firmaDe(it){ return JSON.stringify([PLANTILLA_V, numLocal(), nombreTienda(), urlLogo(), primeraFoto(it.p), partes(it)]); }
  function anuncio(it){
    var f = firmaDe(it), c = ST.ads[it.key];
    if(c && c.firma === f && !c.error) return c;
    c = { firma: f, blob: null, error: false };
    var t = partes(it);
    c.prom = Promise.all([precargarImg(it.p), cargarLogo(), fuentesListas()]).then(function(r){
      if(!r[0]) throw new Error('sin foto');
      return dibujarAnuncio(t, r[0], r[1]);
    }).then(function(b){ c.blob = b; return b; }, function(e){ c.error = true; throw e; });
    c.prom.then(null, function(){});
    ST.ads[it.key] = c;
    return c;
  }
  // Deja listas de antemano (una por vez) las imágenes de lo que está en pantalla, así el botón responde al instante.
  function prepararAnuncios(){
    if(ST.pidiendo || !ST.abierto) return;
    var its = ST.prods.map(function(p){ return item('a' + p.id); }).concat(extrasVisibles()).filter(Boolean);
    var i = 0;
    (function sig(){
      if(!ST.abierto || i >= its.length) return;
      var it = its[i++];
      setTimeout(function(){
        function ig(fmt){ return function(){ return imagenIG(it, fmt).prom; }; }
        anuncio(it).prom.then(ig('historia'), ig('historia')).then(ig('feed'), ig('feed')).then(sig, sig);
      }, 60);
    })();
  }
  var MSG_SIN_IMAGEN = 'No pudimos armar la imagen de este producto. Usá Copiar texto y Foto original.';

  function descargarBlob(b, nombre){
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); if(a.parentNode) a.parentNode.removeChild(a); }, 4000);
  }
  function compartirArchivo(b, nombre){
    if(!(navigator.share && navigator.canShare && window.File)) return null;
    var f = new File([b], nombre, { type: 'image/png' });
    return navigator.canShare({ files: [f] }) ? f : null;
  }

  // «Copiar publicidad»: copia al portapapeles una sola imagen PNG con la foto y todo el texto.
  // La escritura se pide en el mismo toque (iPhone lo exige) y la imagen se entrega como promesa si todavía se está armando.
  window.scCopiar = function(key, btn){
    var it = item(key); if(!it) return;
    var c = anuncio(it);
    if(!puedeCopiarImagen()){
      var f = c.blob ? compartirArchivo(c.blob, nombreAnuncio(it)) : null;
      if(f){
        navigator.share({ files: [f] }).then(function(){}, function(e){ if(e && e.name !== 'AbortError') aviso('No se pudo abrir el menú. Probá con ⬇️ Descargar imagen.'); });
        aviso('Este teléfono no deja copiar imágenes: elegí la app para compartir la publicidad.');
      } else aviso('Este dispositivo no deja copiar imágenes. Usá 📲 Compartir o ⬇️ Descargar imagen.');
      return;
    }
    var escrito;
    try{ escrito = navigator.clipboard.write([new ClipboardItem({ 'image/png': c.blob || c.prom })]); }
    catch(e){ escrito = Promise.reject(e); }
    if(!c.blob) marcar(btn, '⏳ Preparando…');
    escrito.then(function(){
      aviso('Publicidad copiada ✅ Abrí Facebook o WhatsApp y tocá Pegar.');
      marcar(btn, '✅ Publicidad copiada');
    }, function(){
      if(c.error){ aviso(MSG_SIN_IMAGEN); if(btn && btn._orig) marcar(btn, btn._orig); return; }
      if(!c.blob){
        // Navegadores que no aceptan la imagen «en preparación»: se termina de armar y se pide otro toque.
        c.prom.then(function(){ aviso('La publicidad ya está lista. Tocá Copiar publicidad de nuevo.'); if(btn && btn._orig) marcar(btn, btn._orig); }, function(){ aviso(MSG_SIN_IMAGEN); });
        return;
      }
      aviso('Este teléfono no dejó copiar la imagen. Usá 📲 Compartir o ⬇️ Descargar imagen.');
      if(btn && btn._orig) marcar(btn, btn._orig);
    });
  };
  window.scCopiarTexto = function(key, btn){ var it = item(key); if(it) copiarSoloTexto(it, btn); };

  // «Descargar imagen»: la misma imagen publicitaria. En iPhone abre el menú donde está «Guardar imagen» (va a Fotos).
  window.scDescargar = function(key, btn){
    var it = item(key); if(!it) return;
    var c = anuncio(it), nombre = nombreAnuncio(it);
    function bajar(b, enElToque){
      var f = (enElToque && esIphone()) ? compartirArchivo(b, nombre) : null;
      if(f){
        navigator.share({ files: [f] }).then(function(){}, function(e){ if(e && e.name !== 'AbortError'){ descargarBlob(b, nombre); aviso('Descargando la imagen…'); } });
        aviso('Tocá «Guardar imagen» para guardarla en tus fotos.');
        return;
      }
      descargarBlob(b, nombre);
      aviso('Descargando la imagen…');
    }
    if(c.blob) return bajar(c.blob, true);
    marcar(btn, '<i>⏳</i>Preparando');
    aviso('Preparando la imagen…');
    c.prom.then(function(b){ bajar(b, false); }, function(){ aviso(MSG_SIN_IMAGEN); });
  };

  // «Compartir»: la misma imagen publicitaria con el menú del celular (WhatsApp, Facebook, Instagram…).
  window.scCompartir = function(key, btn){
    var it = item(key); if(!it) return;
    if(!(navigator.share && navigator.canShare)){ aviso('Este dispositivo no comparte imágenes desde acá. Usá 📋 Copiar publicidad o ⬇️ Descargar imagen.'); return; }
    var c = anuncio(it), nombre = nombreAnuncio(it);
    function compartir(b){
      var f = compartirArchivo(b, nombre);
      if(!f){ aviso('Este dispositivo no comparte imágenes desde acá. Usá ⬇️ Descargar imagen.'); return; }
      navigator.share({ files: [f] }).then(function(){}, function(e){
        if(e && e.name === 'AbortError') return;
        if(e && e.name === 'NotAllowedError') aviso('La imagen ya está lista. Tocá 📲 Compartir de nuevo.');
        else aviso('No se pudo abrir el menú de compartir. Probá con ⬇️ Descargar imagen.');
      });
    }
    if(c.blob) return compartir(c.blob);
    marcar(btn, '<i>⏳</i>Preparando');
    aviso('Preparando la imagen…');
    c.prom.then(compartir, function(){ aviso(MSG_SIN_IMAGEN); });
  };

  // «Foto original»: solo la foto que cargó el local, sin diseño.
  window.scFoto = function(key){
    var it = item(key); if(!it) return;
    var p = it.p, f = ST.archivos[claveFoto(p)];
    if(f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] }) && esIphone()){
      // En iPhone, "Guardar imagen" está dentro del menú de compartir.
      navigator.share({ files: [f] }).then(function(){}, function(){});
      return;
    }
    if(f && window.URL && URL.createObjectURL){
      descargarBlob(f, f.name);
      aviso('Descargando la foto…');
    } else if(fotoUrl(p, 1600)){
      window.open(fotoUrl(p, 1600), '_blank');
      aviso('Mantené apretada la foto y elegí Guardar imagen.');
    } else {
      aviso('Este producto no tiene foto cargada.');
    }
  };


  // ===== Instagram: Historia (1080 × 1920) y Feed (1080 × 1350) =====
  // Imagen propia para cada formato, armada en el celular con canvas: logo y nombre del local, foto entera, título, precio.
  // La Historia lleva todo en la imagen (sin texto aparte). El Feed además copia el texto para pegarlo en el pie de foto.
  // Instagram no deja precargar el texto ni publicar desde la compu: se comparte con el menú del celular.
  var IG_FMT = {
    historia: { alto: 1920, arriba: 210, abajo: 270, logo: 120, nombre: 54, sub: 32, tit: [72, 66, 60, 54, 48], titMax: 3, precio: 160, antes: 38, cta: 42, gap: 44 },
    feed:     { alto: 1350, arriba: 44,  abajo: 52,  logo: 100, nombre: 46, sub: 28, tit: [62, 56, 50, 46],     titMax: 2, precio: 132, antes: 34, cta: 0,  gap: 32 }
  };
  // Corta en renglones con el primer tamaño que entra; si ni el más chico entra, el último renglón termina en «…».
  function ajustar(ctx, texto, ancho, tams, maxR, peso, fam){
    var tam, rs, i;
    for(i = 0; i < tams.length; i++){
      tam = tams[i]; ctx.font = fuente(peso, tam, fam);
      rs = renglones(ctx, texto, ancho);
      if(rs.length <= maxR) return { tam: tam, rs: rs };
    }
    rs = rs.slice(0, maxR);
    var u = rs[maxR - 1] || '';
    while(u && ctx.measureText(u + '…').width > ancho){ var g = grafemas(u); g.pop(); u = g.join('').replace(/\s+$/, ''); }
    rs[maxR - 1] = u + '…';
    return { tam: tam, rs: rs };
  }
  function dibujarIG(fmt, it, img, logo){
    var F = IG_FMT[fmt], W = ANCHO, H = F.alto, M = 60, CW = W - 2 * M, i;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    if(!ctx) return Promise.reject(new Error('canvas'));
    cv.width = W; cv.height = H;
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    var p = it.p, precio = Number(p.precio) || 0, antes = Number(p.precio_antes) || 0;
    var titulo = limpio(it.pub.titulo) || limpio(p.titulo).toUpperCase();
    var nombre = nombreTienda(), local = numLocal();

    // Fondo con los colores de la sección
    var gr = ctx.createLinearGradient(0, 0, W * 0.4, H);
    gr.addColorStop(0, '#3b0764'); gr.addColorStop(0.55, '#6d28d9'); gr.addColorStop(1, '#a21caf');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.beginPath(); ctx.arc(W - 60, H * 0.12, 260, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(40, H * 0.86, 200, 0, 2 * Math.PI); ctx.fill();

    // Medidas de cada bloque (la foto se queda con el lugar que sobra)
    var L = F.logo, xT = M + L + 24, wT = W - xT - M;
    var nom = ajustar(ctx, nombre, wT, [F.nombre, F.nombre - 6, F.nombre - 12], 2, 800);
    var hHead = Math.max(L, nom.rs.length * Math.round(nom.tam * 1.15) + 8 + F.sub);
    var tit = ajustar(ctx, titulo, CW, F.tit, F.titMax, 800);
    var lhT = Math.round(tit.tam * 1.16), hTit = tit.rs.length * lhT;
    var tP = F.precio, txtP = pesos(precio);
    ctx.font = fuente(400, tP, FUENTE_PRECIO);
    while(tP > 60 && ctx.measureText(txtP).width > CW - 120){ tP -= 6; ctx.font = fuente(400, tP, FUENTE_PRECIO); }
    var wP = ctx.measureText(txtP).width;
    var txtA = antes > precio ? 'Antes ' + pesos(antes) : '';
    ctx.font = fuente(600, F.antes);
    var wA = txtA ? ctx.measureText(txtA).width : 0;
    var capP = Math.round(tP * 0.72), hPill = 36 + capP + 34 + (txtA ? F.antes + 16 : 0);
    var wPill = Math.min(CW, Math.max(wP, wA) + 110);
    var cta = F.cta ? ajustar(ctx, '¡Consultanos y vení a conocernos!', CW, [F.cta, F.cta - 6], 1, 700) : null;
    var hCta = cta ? Math.round(cta.tam * 1.2) : 0;
    var nBloques = cta ? 5 : 4;
    var libre = H - F.arriba - F.abajo - hHead - hTit - hPill - hCta - F.gap * (nBloques - 1) - 8;
    var a = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    var ph = Math.max(120, Math.min(libre, CW / a)), pw = ph * a;
    var sobra = Math.max(0, libre - ph);
    var y = F.arriba + Math.round(sobra / 2);

    // Encabezado: logo (o número), nombre del local, "Local N · Feria del Litoral"
    var ly = y + (hHead - L) / 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(M + L / 2, ly + L / 2, L / 2, 0, 2 * Math.PI); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
    if(logo){
      var la = (logo.naturalWidth || 1) / (logo.naturalHeight || 1), lw = L - 14, lh = L - 14;
      if(la > 1) lh = lw / la; else lw = lh * la;
      ctx.drawImage(logo, M + (L - lw) / 2, ly + (L - lh) / 2, lw, lh);
    } else {
      ctx.fillStyle = '#6d28d9'; ctx.font = fuente(400, Math.round(L * 0.6), FUENTE_PRECIO); ctx.textAlign = 'center';
      ctx.fillText(String(local), M + L / 2, ly + L * 0.2 + 4); ctx.textAlign = 'left';
    }
    ctx.restore();
    var lhN = Math.round(nom.tam * 1.15), hN = nom.rs.length * lhN + 8 + F.sub, ny = y + (hHead - hN) / 2;
    ctx.fillStyle = '#ffffff'; ctx.font = fuente(800, nom.tam);
    for(i = 0; i < nom.rs.length; i++) ctx.fillText(nom.rs[i], xT, ny + i * lhN);
    ctx.fillStyle = '#fde68a'; ctx.font = fuente(600, F.sub);
    ctx.fillText('Local ' + local + ' · Feria del Litoral', xT, ny + nom.rs.length * lhN + 8);
    y += hHead + F.gap;

    // Foto entera, sin recortar ni deformar, en una tarjeta blanca
    var px = (W - pw) / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    caja(ctx, px, y, pw, ph, 26); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    ctx.save(); caja(ctx, px, y, pw, ph, 26); ctx.clip();
    ctx.imageSmoothingEnabled = true; try{ ctx.imageSmoothingQuality = 'high'; }catch(e){}
    ctx.drawImage(img, px, y, pw, ph); ctx.restore();
    y += ph + F.gap;

    // Título del producto, centrado
    ctx.fillStyle = '#ffffff'; ctx.font = fuente(800, tit.tam); ctx.textAlign = 'center';
    for(i = 0; i < tit.rs.length; i++) ctx.fillText(tit.rs[i], W / 2, y + i * lhT + (lhT - tit.tam) / 2);
    y += hTit + F.gap;

    // Precio en una píldora amarilla
    var xP = (W - wPill) / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    caja(ctx, xP, y, wPill, hPill, 34); ctx.fillStyle = '#facc15'; ctx.fill(); ctx.restore();
    ctx.fillStyle = '#3b0764'; ctx.font = fuente(400, tP, FUENTE_PRECIO);
    ctx.textBaseline = 'alphabetic'; ctx.fillText(txtP, W / 2, y + 36 + capP); ctx.textBaseline = 'top';
    if(txtA){
      var ay = y + 36 + capP + 20;
      ctx.fillStyle = '#7c2d12'; ctx.font = fuente(600, F.antes);
      ctx.fillText(txtA, W / 2, ay);
      var aw = ctx.measureText(pesos(antes)).width;
      ctx.fillRect(W / 2 + wA / 2 - aw, ay + F.antes * 0.55, aw, 3);
    }
    y += hPill + F.gap;

    if(cta){ ctx.fillStyle = '#ffffff'; ctx.font = fuente(700, cta.tam); ctx.fillText(cta.rs[0], W / 2, y); }
    ctx.textAlign = 'left';

    return new Promise(function(res, rej){
      cv.toBlob(function(b){ cv.width = 0; cv.height = 0; if(b) res(b); else rej(new Error('png')); }, 'image/jpeg', 0.92);
    });
  }
  // ===== Historia de Instagram (1080 × 1920): tres estilos con vista previa =====
  // La foto del producto va a pantalla completa (si no alcanza, se extiende desenfocada, sin deformarla) y todo el texto
  // va encima, con un degradé oscuro abajo. Blanco como color principal y fucsia de la Feria (#E80B5E) como acento.
  // Respeta las zonas seguras de Instagram (arriba y abajo quedan libres los controles de la app).
  // No inventa nada: nombre del local, número, título, descripción, talles y precios salen del producto y del texto ya armado.
  var HF = { fucsia: '#e80b5e', fucsiaClaro: '#ff3d86', fucsiaOsc: '#9e0640', tinta: '#140e18', oro: '#f0cf8a', oroOsc: '#c89b4a' };
  var ESTILOS_H = [
    { id: 'premium', nombre: 'Premium Editorial', sub: 'Elegante' },
    { id: 'impacto', nombre: 'Impacto Comercial', sub: 'Precio protagonista' },
    { id: 'urban', nombre: 'Urban', sub: 'Deportivo' },
    { id: 'navidad', nombre: 'Navideño', sub: 'Fiestas' }
  ];
  var CLAVE_ESTILO = 'sc_estilo_historia';
  function estiloValido(v){ for(var i = 0; i < ESTILOS_H.length; i++) if(ESTILOS_H[i].id === v) return v; return ''; }
  function estiloHistoria(){ var v = ''; try{ v = estiloValido(localStorage.getItem(CLAVE_ESTILO)); }catch(e){} return v || 'impacto'; }
  function guardarEstilo(v){ try{ if(estiloValido(v)) localStorage.setItem(CLAVE_ESTILO, v); }catch(e){} }

  var LOGO_FERIA = null;
  function cargarLogoFeria(){
    if(LOGO_FERIA) return LOGO_FERIA;
    // Logo original de la Feria (PNG con fondo transparente). Se baja como archivo (blob) para que la imagen se pueda exportar siempre.
    LOGO_FERIA = !window.fetch ? Promise.resolve(null)
      : fetch('logo-feria.png').then(function(r){ if(!r.ok) throw new Error('logo'); return r.blob(); }).then(imagenDe).catch(function(){ return null; });
    return LOGO_FERIA;
  }
  // Para la historia se pide la foto más grande (2000 px) así sale nítida a pantalla completa; si no se puede, la de siempre.
  function fotoHistoria(p){
    var id = 'H|' + claveFoto(p);
    if(ST.imgs[id]) return ST.imgs[id];
    var f = primeraFoto(p);
    if(!f || f.indexOf('http') === 0 || !window.fetch){ ST.imgs[id] = precargarImg(p); return ST.imgs[id]; }
    ST.imgs[id] = fetch(fotoUrl(p, 2000), { mode: 'cors' }).then(function(r){ if(!r.ok) throw new Error('foto'); return r.blob(); })
      .then(imagenDe).then(function(im){ return im || precargarImg(p); }, function(){ return precargarImg(p); })
      .then(function(im){ if(!im) delete ST.imgs[id]; return im; });
    return ST.imgs[id];
  }

  // Busca franjas casi negras en los bordes de la foto (capturas, fotos con barras) y devuelve el recorte útil.
  function recorteUtil(img){
    var iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
    var todo = { x: 0, y: 0, w: iw, h: ih };
    try{
      var k = Math.min(1, 240 / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data;
      function oscuro(i){ return d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 < 34; }
      // 90%: también saca la barra negra de abajo de una captura de celular (con sus íconos de navegación).
      function fila(y){ var n = 0; for(var i = 0; i < w; i++) if(oscuro((y * w + i) * 4)) n++; return n >= w * 0.9; }
      function col(xx, y0, y1){ var n = 0, t = 0; for(var y = y0; y < y1; y++){ t++; if(oscuro((y * w + xx) * 4)) n++; } return t && n >= t * 0.97; }
      var a = 0, b = h - 1, l = 0, r = w - 1, lim = 0.45;
      while(a < h * lim && fila(a)) a++;
      while(b > h * (1 - lim) && fila(b)) b--;
      while(l < w * lim && col(l, a, b + 1)) l++;
      while(r > w * (1 - lim) && col(r, a, b + 1)) r--;
      c.width = 0; c.height = 0;
      if(a === 0 && b === h - 1 && l === 0 && r === w - 1) return todo;
      var m = 1 / k, x0 = Math.ceil(l * m) + 1, y0 = Math.ceil(a * m) + 1;
      var x1 = Math.floor((r + 1) * m) - 1, y1 = Math.floor((b + 1) * m) - 1;
      if(x1 - x0 < iw * 0.3 || y1 - y0 < ih * 0.3) return todo;
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }catch(e){ return todo; }
  }

  // Dónde está el producto: si la foto tiene fondo liso (producto sobre fondo), busca su contorno;
  // si es una escena (local, maniquí, ambiente), toma el centro. Sirve para no taparlo con el texto.
  function sujetoDe(img, r){
    var def = { x: r.x + r.w * 0.14, y: r.y + r.h * 0.1, w: r.w * 0.72, h: r.h * 0.78, liso: false };
    try{
      var k = Math.min(1, 120 / Math.max(r.w, r.h)), w = Math.max(8, Math.round(r.w * k)), h = Math.max(8, Math.round(r.h * k));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'); x.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data; c.width = 0; c.height = 0;
      var borde = [], i, j;
      for(i = 0; i < w; i++){ borde.push(i * 4, ((h - 1) * w + i) * 4); }
      for(j = 1; j < h - 1; j++){ borde.push(j * w * 4, (j * w + w - 1) * 4); }
      var R = 0, G = 0, B = 0;
      borde.forEach(function(p){ R += d[p]; G += d[p + 1]; B += d[p + 2]; });
      R /= borde.length; G /= borde.length; B /= borde.length;
      function dif(p){ return Math.abs(d[p] - R) + Math.abs(d[p + 1] - G) + Math.abs(d[p + 2] - B); }
      var dev = 0; borde.forEach(function(p){ dev += dif(p); }); dev /= borde.length;
      if(dev > 38) return def;
      var filas = [], cols = [];
      for(j = 0; j < h; j++) filas.push(0);
      for(i = 0; i < w; i++) cols.push(0);
      for(j = 0; j < h; j++) for(i = 0; i < w; i++) if(dif((j * w + i) * 4) > 54){ filas[j]++; cols[i]++; }
      var y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1;
      while(y0 < h && filas[y0] < w * 0.02) y0++;
      while(y1 > y0 && filas[y1] < w * 0.02) y1--;
      while(x0 < w && cols[x0] < h * 0.02) x0++;
      while(x1 > x0 && cols[x1] < h * 0.02) x1--;
      if(y0 >= y1 || x0 >= x1 || (y1 - y0) * (x1 - x0) < w * h * 0.04) return def;
      var px = w * 0.03, py = h * 0.03;
      x0 = Math.max(0, x0 - px); x1 = Math.min(w, x1 + 1 + px); y0 = Math.max(0, y0 - py); y1 = Math.min(h, y1 + 1 + py);
      return { x: r.x + x0 / k, y: r.y + y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k, liso: true };
    }catch(e){ return def; }
  }

  // Cuánto se puede recortar a los costados según el tipo de producto (calzado, tecnología y juguetes se muestran enteros).
  function perfilProducto(p){
    var d = ST.d || {};
    var t = sinTildes([p.cat, p.subcat, p.titulo, d.rubro, (d.rubros || []).join(' ')].join(' '));
    if(/comida|gastro|aliment|bebida|cafe|helad|pizza|empanad|torta|dulce|panad|vino|cerveza|gin |fernet|sandwich|hambur|burger|chocolat|alfajor/.test(t)) return { id: 'gastronomia', zoom: 1.45 };
    if(/celular|auricular|parlante|cargador|cable|tecno|electr|smart|notebook|tablet|consola|joystick|mouse|teclado|camara|tv |televisor/.test(t)) return { id: 'tecnologia', zoom: 1.06 };
    if(/zapatilla|calzado|zapato|bota|sandalia|ojota|botin|pantufla/.test(t)) return { id: 'calzado', zoom: 1.06 };
    if(/juguete|munec|peluche|lego|juego|didactic|bebe/.test(t)) return { id: 'juguetes', zoom: 1.1 };
    if(/cartera|bolso|mochila|billetera|anteojo|lente|collar|aro|pulsera|anillo|accesorio|gorra|bijou|reloj|cinturon|perfume/.test(t)) return { id: 'accesorios', zoom: 1.12 };
    return { id: 'indumentaria', zoom: 1.34 };
  }

  var RX_EMOJI = null;
  try{ RX_EMOJI = new RegExp('[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\uFE0F\\u200D\\u20E3]', 'gu'); }catch(e){}
  function sinEmojis(s){
    s = String(s == null ? '' : s).replace(/\r/g, '');
    s = RX_EMOJI ? s.replace(RX_EMOJI, ' ') : s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE0F\u200D]/g, ' ');
    return s.replace(/[•▪►]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
  }
  var CHICAS = { de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, y: 1, e: 1, o: 1, u: 1, en: 1, con: 1, para: 1, a: 1, al: 1, por: 1, sin: 1, un: 1, una: 1 };
  // Los títulos de la IA vienen en MAYÚSCULAS: se pasan a «Título de Producto» (los códigos con números quedan como están).
  function tituloLindo(s){
    s = limpio(sinEmojis(s).replace(/\n/g, ' ').replace(/[¡!]+/g, function(m){ return m; }));
    var letras = s.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
    if(!letras || letras !== letras.toUpperCase()) return primeraMayus(s);
    return s.split(' ').map(function(w, i){
      if(/\d/.test(w)) return w;
      var m = w.toLowerCase();
      if(i > 0 && CHICAS[m]) return m;
      var k = m.search(/[a-záéíóúüñ]/);
      return k < 0 ? m : m.slice(0, k) + m.charAt(k).toUpperCase() + m.slice(k + 1);
    }).join(' ');
  }
  // Descripción en pocas líneas: frases enteras si entran; si no, se corta con «…».
  function descCorta(ctx, s, ancho, tams, peso, maxR, fam){
    s = sinEmojis(s).replace(/\n+/g, ' ').replace(/\s+/g, ' ').replace(/^[-–—:;,.\s]+/, '').trim();
    if(!s) return { tam: tams[0], rs: [] };
    var frases = s.match(/[^.!?]+[.!?]*/g) || [s];
    for(var i = 0; i < tams.length; i++){
      ctx.font = fuente(peso, tams[i], fam);
      var acc = '';
      for(var j = 0; j < frases.length; j++){
        var prueba = limpio(acc + ' ' + frases[j]);
        if(renglones(ctx, prueba, ancho).length <= maxR) acc = prueba; else break;
      }
      if(acc) return { tam: tams[i], rs: renglones(ctx, acc, ancho) };
    }
    return ajustar(ctx, s, ancho, tams, maxR, peso, fam);
  }

  function lienzo(w, h){ var c = document.createElement('canvas'); c.width = w; c.height = h; return { c: c, x: c.getContext('2d') }; }
  function espaciar(ctx, px){ try{ ctx.letterSpacing = px + 'px'; }catch(e){} }
  // Texto con opciones: peso, tamaño, familia, color, espaciado, inclinación (cursiva deportiva), alineación y sombra suave.
  function texto(ctx, s, x, y, o){
    ctx.save();
    ctx.font = fuente(o.peso, o.tam, o.fam); espaciar(ctx, o.esp || 0);
    ctx.fillStyle = o.color || '#ffffff'; ctx.textBaseline = 'top'; ctx.textAlign = o.alinear || 'left';
    if(o.sombra){ ctx.shadowColor = 'rgba(0,0,0,' + o.sombra + ')'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2; }
    if(o.skew){ ctx.translate(x, y + o.tam); ctx.transform(1, 0, -o.skew, 1, 0, 0); ctx.fillText(s, 0, -o.tam); }
    else ctx.fillText(s, x, y);
    ctx.restore();
  }
  function ancho(ctx, s, peso, tam, fam, esp){ ctx.save(); ctx.font = fuente(peso, tam, fam); espaciar(ctx, esp || 0); var w = ctx.measureText(s).width; ctx.restore(); return w; }
  function altoMay(ctx, s, peso, tam, fam){
    ctx.save(); ctx.font = fuente(peso, tam, fam); ctx.textBaseline = 'alphabetic';
    var m = ctx.measureText(s), a = m && m.actualBoundingBoxAscent;
    ctx.restore();
    return a > 0 ? a : tam * (fam === FUENTE_PRECIO ? 0.7 : 0.727);
  }
  // Ajusta un texto con espaciado entre letras (ajustar() mide sin espaciado).
  function ajustarEsp(ctx, s, w, tams, maxR, peso, fam, esp){ ctx.save(); espaciar(ctx, esp || 0); var r = ajustar(ctx, s, w, tams, maxR, peso, fam); ctx.restore(); return r; }
  function poligono(ctx, pts, r){
    var n = pts.length; ctx.beginPath();
    var m0 = [(pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2];
    ctx.moveTo(m0[0], m0[1]);
    for(var i = 0; i < n; i++){ var a = pts[i], b = pts[(i + 1) % n]; ctx.arcTo(a[0], a[1], b[0], b[1], r); }
    ctx.closePath();
  }
  // Barra fucsia inclinada (la «/» al lado del nombre y del título).
  function barra(ctx, x, y, grosor, h){
    var sk = h * 0.2;
    ctx.save(); ctx.fillStyle = HF.fucsia; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8;
    poligono(ctx, [[x + sk, y], [x + sk + grosor, y], [x + grosor, y + h], [x, y + h]], 2); ctx.fill(); ctx.restore();
  }
  // Una frase corta de la descripción que entre entera en un renglón (si ninguna entra, nada: nunca se corta con «…»).
  function fraseCorta(ctx, s, w, peso, tams){
    s = sinEmojis(String(s || '')).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if(!s) return '';
    var fr = (s.match(/[^.!?,;:]+/g) || []).map(function(x){ return limpio(x).replace(/^[-–—\s]+/, ''); }).filter(function(x){ return x.length >= 6; });
    for(var i = 0; i < tams.length; i++){
      ctx.save(); ctx.font = fuente(peso, tams[i]);
      for(var j = 0; j < Math.min(fr.length, 3); j++) if(ctx.measureText(fr[j]).width <= w){ ctx.restore(); return primeraMayus(fr[j]); }
      ctx.restore();
    }
    return '';
  }
  // Paralelogramo inclinado (etiqueta deportiva).
  function etiqueta(ctx, x, y, w, h, sk, r){ poligono(ctx, [[x + sk, y], [x + w, y], [x + w - sk, y + h], [x, y + h]], r || 0); }
  function pin(ctx, x, y, s, color){
    var r = s * 0.36, cx = x + r, cy = y + r;
    ctx.save(); ctx.beginPath(); ctx.moveTo(cx, y + s);
    ctx.bezierCurveTo(cx - r * 0.3, y + s * 0.76, cx - r, cy + r * 0.62, cx - r, cy);
    ctx.arc(cx, cy, r, Math.PI, 0);
    ctx.bezierCurveTo(cx + r, cy + r * 0.62, cx + r * 0.3, y + s * 0.76, cx, y + s);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.4, 0, 2 * Math.PI); ctx.fill();
    ctx.restore();
  }
  // Medidas del lienzo de los estilos (la historia usa 1080 × 1920 tal cual; el Feed las cambia mientras dibuja).
  var LW = ANCHO, LH = 1920, LS = 1;
  // Degradé suave (sin cortes) de y0 a y1, del alfa a0 al a1.
  function degrade(ctx, y0, y1, a0, a1, rgb){
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    for(var k = 0; k <= 10; k++){ var t = k / 10, e = t * t * (3 - 2 * t); g.addColorStop(t, 'rgba(' + (rgb || '10,7,12') + ',' + (a0 + (a1 - a0) * e).toFixed(3) + ')'); }
    // Bordes redondeados en píxeles reales (en el Feed el lienzo está achicado) para que dos degradés seguidos no dejen una línea.
    var ya = Math.round(Math.min(y0, y1) * LS) / LS, yb = Math.round(Math.max(y0, y1) * LS) / LS;
    ctx.fillStyle = g; ctx.fillRect(0, ya, LW, yb - ya);
  }
  // Luminosidad promedio (0 oscuro, 1 claro) de una franja ya dibujada: decide cuánto oscurecer para que el texto se lea.
  function luz(ctx, y, h){
    try{
      var d = ctx.getImageData(0, Math.max(0, Math.round(y * LS)), ANCHO, Math.max(1, Math.round(h * LS))).data, s = 0, n = 0;
      for(var i = 0; i < d.length; i += 4 * 29){ s += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255; n++; }
      return n ? s / n : 0.5;
    }catch(e){ return 0.5; }
  }
  // Líneas de luz fucsia en el borde de abajo.
  function lineasLuz(ctx, W, H, rectas){
    var ls = rectas
      ? [[-60, H - 10, W + 60, H - 200, 5, 0.95], [-60, H + 40, W + 60, H - 110, 3, 0.7], [200, H + 40, W + 60, H - 40, 2, 0.5]]
      : [[-60, H - 40, 330, H - 30, 720, H - 120, W + 60, H - 240, 4, 0.95], [-60, H - 10, 380, H - 110, 760, H - 20, W + 60, H - 120, 2.5, 0.7], [-60, H + 20, 420, H - 50, 820, H + 10, W + 60, H - 50, 2, 0.5]];
    ctx.save();
    ls.forEach(function(l){
      var a = l[l.length - 1], lw = l[l.length - 2];
      var g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(232,11,94,0)'); g.addColorStop(0.35, 'rgba(255,61,134,' + a + ')'); g.addColorStop(0.75, 'rgba(232,11,94,' + a + ')'); g.addColorStop(1, 'rgba(232,11,94,0)');
      ctx.beginPath(); ctx.moveTo(l[0], l[1]);
      if(rectas) ctx.lineTo(l[2], l[3]); else ctx.bezierCurveTo(l[2], l[3], l[4], l[5], l[6], l[7]);
      ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.shadowColor = 'rgba(232,11,94,.9)'; ctx.shadowBlur = 16; ctx.stroke();
    });
    ctx.restore();
  }

  // Coloca la foto: a pantalla completa cuando se puede; si no, centrada y con una extensión desenfocada de la misma foto.
  function ponerFoto(ctx, img, r, sub, perfil, zona){
    var W = LW, H = LH;
    var sFit = W / r.w, sCover = Math.max(W / r.w, H / r.h);
    var zoom = sub.liso ? perfil.zoom : Math.max(perfil.zoom, 1.67);
    var s = Math.max(sFit, Math.min(sCover, sFit * zoom));
    if(sub.liso){
      if(sub.w * s > W * 0.94) s = Math.max(sFit, W * 0.94 / sub.w);           // el producto entero a lo ancho
      var libre = (zona.b + 150) - (zona.a - 40);                                 // que el texto no lo tape
      if(sub.h * s > libre) s = Math.max(sFit * 0.86, Math.min(s, libre / sub.h));
    }
    var dw = r.w * s, dh = r.h * s;
    var cx = (sub.x + sub.w / 2 - r.x) * s, cy = (sub.y + sub.h / 2 - r.y) * s, yc = (zona.a + zona.b) / 2;
    var dx = dw >= W ? Math.min(0, Math.max(W - dw, W / 2 - cx)) : (W - dw) / 2;
    var dy = dh >= H ? Math.min(0, Math.max(H - dh, yc - cy)) : Math.min(H - dh, Math.max(0, yc - cy));
    ctx.imageSmoothingEnabled = true; try{ ctx.imageSmoothingQuality = 'high'; }catch(e){}
    var cubre = dx <= 0.5 && dy <= 0.5 && dx + dw >= W - 0.5 && dy + dh >= H - 0.5;
    if(cubre){ ctx.drawImage(img, r.x, r.y, r.w, r.h, dx, dy, dw, dh); return; }
    // Fondo: la misma foto muy desenfocada (se achica y se vuelve a agrandar en pasos, funciona en todos los celulares).
    var sc = Math.max(W / r.w, H / r.h), cw = W / sc, ch = H / sc, cx0 = r.x + (r.w - cw) / 2, cy0 = r.y + (r.h - ch) / 2;
    var a = lienzo(12, Math.round(12 * H / W)), b = lienzo(54, Math.round(54 * H / W)), c2 = lienzo(216, Math.round(216 * H / W));
    [a, b, c2].forEach(function(l){ l.x.imageSmoothingEnabled = true; try{ l.x.imageSmoothingQuality = 'high'; }catch(e){} });
    a.x.drawImage(img, cx0, cy0, cw, ch, 0, 0, a.c.width, a.c.height);
    b.x.drawImage(a.c, 0, 0, b.c.width, b.c.height); c2.x.drawImage(b.c, 0, 0, c2.c.width, c2.c.height);
    ctx.drawImage(c2.c, 0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(0, 0, W, H);
    a.c.width = b.c.width = c2.c.width = 0;
    // La foto nítida encima, con los bordes fundidos con el fondo (sin marco ni recuadro).
    var o = lienzo(W, H), F = 110, g;
    o.x.imageSmoothingEnabled = true; try{ o.x.imageSmoothingQuality = 'high'; }catch(e){}
    o.x.drawImage(img, r.x, r.y, r.w, r.h, dx, dy, dw, dh);
    o.x.globalCompositeOperation = 'destination-out';
    function borra(x0, y0, x1, y1, rx, ry, rw, rh){ g = o.x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.x.fillStyle = g; o.x.fillRect(rx, ry, rw, rh); }
    if(dy > 0.5) borra(0, dy, 0, dy + F, 0, dy - 1, W, F + 1);
    if(dy + dh < H - 0.5) borra(0, dy + dh, 0, dy + dh - F, 0, dy + dh - F, W, F + 1);
    if(dx > 0.5) borra(dx, 0, dx + F, 0, dx - 1, 0, F + 1, H);
    if(dx + dw < W - 0.5) borra(dx + dw, 0, dx + dw - F, 0, dx + dw - F, 0, F + 1, H);
    ctx.drawImage(o.c, 0, 0); o.c.width = 0;
  }

  // ---------- Los tres estilos ----------
  // Cada estilo dibuja su encabezado y su bloque de abajo. bloque(..., dib=false) solo mide el alto.
  // Como la imagen de referencia de Roberto: el nombre bien arriba y el bloque de abajo compacto, cerca del borde.
  var M_H = 64, SEGURO_ARRIBA = 64, PISO_H = 1806;
  // El Feed (1080 × 1350) usa los mismos tres estilos: se dibuja en un lienzo virtual más grande (LW × LH) y se achica
  // con LS, así todo queda en la misma proporción que la historia pero con más lugar para la foto.
  // Abajo no hay controles de Instagram, así que el bloque baja más (PISO).
  var FEED_ESC = 0.76;
  function medidasIG(fmt){
    if(fmt === 'feed'){ var ls = FEED_ESC; return { LS: ls, LW: ANCHO / ls, LH: 1350 / ls, PISO: 1350 / ls - 96, alto: 1350 }; }
    return { LS: 1, LW: ANCHO, LH: 1920, PISO: PISO_H, alto: 1920 };
  }

  function datosHistoria(it){
    var t = partes(it), p = it.p;
    return {
      titulo: tituloLindo(it.pub.titulo || p.titulo),
      desc: String(t.descripcion || ''),
      talles: tallesLindos(p.talles),
      precio: Number(p.precio) || 0,
      antes: (Number(p.precio_antes) || 0) > (Number(p.precio) || 0) ? Number(p.precio_antes) : 0,
      nombre: limpio(sinEmojis(nombreTienda())),
      local: numLocal()
    };
  }
  // «s,m,l,xl» → «S, M, L, XL» (solo cambia mayúsculas y espacios; no agrega nada).
  function tallesLindos(t){
    t = limpio(t); if(!t) return '';
    return t.split(/\s*[,;\/]\s*/).filter(Boolean).map(function(x){ return x.length <= 4 ? x.toUpperCase() : primeraMayus(x); }).join(', ');
  }
  function numeroPrecio(n){ return pesos(n).replace(/^\$/, ''); }
  // Logo de la Feria arriba a la derecha (sutil, con su archivo original).
  function logoArriba(ctx, logoFeria, w){
    if(!logoFeria) return 0;
    var a = (logoFeria.naturalWidth || 3) / (logoFeria.naturalHeight || 1), h = w / a;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 16;
    ctx.drawImage(logoFeria, LW - M_H - w + 12, SEGURO_ARRIBA - 4, w, h);
    ctx.restore();
    return w;
  }
  function antesTxt(d){ return d.antes ? 'Antes $' + numeroPrecio(d.antes) : ''; }
  function tachado(ctx, s, x, y, o, color){
    texto(ctx, s, x, y, o);
    var w = ancho(ctx, s, o.peso, o.tam, o.fam, o.esp), wn = ancho(ctx, '$' + s.split('$')[1], o.peso, o.tam, o.fam, o.esp);
    ctx.save(); ctx.fillStyle = color; ctx.fillRect(x + w - wn - 2, y + o.tam * 0.52, wn + 4, Math.max(3, o.tam * 0.09)); ctx.restore();
  }

  // ---- Adornos del estilo Navideño (siempre iguales para la misma imagen: no usan azar) ----
  function azar(i, k){ var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  // Destello de cuatro puntas.
  function estrella(ctx, cx, cy, r, color, alfa){
    ctx.save(); ctx.globalAlpha = alfa == null ? 1 : alfa; ctx.fillStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = r * 1.2;
    ctx.beginPath(); ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r * 0.72, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r * 0.72, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Nieve suave arriba (más densa en el borde, se desvanece hacia el medio) y algunos destellos dorados.
  function nieve(ctx, W, H){
    ctx.save();
    for(var i = 0; i < 90; i++){
      var x = azar(i, 1) * W, t = azar(i, 2), y = t * t * H * 0.55, r = 2.2 + azar(i, 3) * 4.2;
      ctx.globalAlpha = (0.35 + azar(i, 4) * 0.55) * (1 - y / (H * 0.62));
      ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = r * 2;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
    [[0.9, 0.16, 15], [0.8, 0.24, 9], [0.06, 0.2, 10], [0.95, 0.33, 7], [0.14, 0.31, 7]].forEach(function(e){
      estrella(ctx, e[0] * W, e[1] * H * 0.62 + 90, e[2], HF.oro, 0.85);
    });
  }
  // Marco dorado fino, como una tarjeta de fiestas.
  function marcoOro(ctx, W, H){
    var m = 26;
    ctx.save(); ctx.strokeStyle = 'rgba(240,207,138,.75)'; ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6;
    caja(ctx, m, m, W - 2 * m, H - 2 * m, 18); ctx.stroke(); ctx.restore();
  }
  // Ramita de acebo: dos hojas verdes y tres bolitas rojas.
  function acebo(ctx, x, y, k){
    function hoja(cx, cy, ang){
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      var g = ctx.createLinearGradient(-22 * k, 0, 22 * k, 0); g.addColorStop(0, '#1d6b3b'); g.addColorStop(1, '#2f8f52');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-24 * k, 0);
      ctx.bezierCurveTo(-12 * k, -14 * k, 12 * k, -14 * k, 24 * k, 0);
      ctx.bezierCurveTo(12 * k, 14 * k, -12 * k, 14 * k, -24 * k, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.moveTo(-20 * k, 0); ctx.lineTo(20 * k, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8;
    hoja(x - 18 * k, y, -0.5); hoja(x + 18 * k, y, 0.5);
    [[-7, -8], [7, -8], [0, 3]].forEach(function(b){
      ctx.beginPath(); ctx.arc(x + b[0] * k, y + b[1] * k, 8 * k, 0, 2 * Math.PI);
      var g = ctx.createRadialGradient(x + b[0] * k - 3 * k, y + b[1] * k - 3 * k, 1, x + b[0] * k, y + b[1] * k, 8 * k);
      g.addColorStop(0, '#ff6b7d'); g.addColorStop(1, '#c4102b'); ctx.fillStyle = g; ctx.fill();
    });
    ctx.restore();
  }
  // Guirnalda de lucecitas abajo, en dos tramos que cuelgan.
  function guirnalda(ctx, W, H){
    var y0 = H - 58, cae = 26, n = 0;
    ctx.save();
    ctx.strokeStyle = 'rgba(240,207,138,.55)'; ctx.lineWidth = 2;
    for(var tramo = 0; tramo < 2; tramo++){
      var xa = -20 + tramo * (W + 40) / 2, xb = xa + (W + 40) / 2, xm = (xa + xb) / 2;
      ctx.beginPath(); ctx.moveTo(xa, y0); ctx.quadraticCurveTo(xm, y0 + cae * 2, xb, y0); ctx.stroke();
      for(var k = 1; k < 8; k++){
        var t = k / 8, x = (1 - t) * (1 - t) * xa + 2 * (1 - t) * t * xm + t * t * xb, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + cae * 2) + t * t * y0;
        var col = [HF.oro, HF.fucsiaClaro, '#ffffff'][n++ % 3];
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(x, y + 9, 6.5, 9, 0, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  }

  var DISENO_H = {
    // 1) Impacto Comercial: como la referencia. Letra negrita en cursiva, precio enorme en etiqueta fucsia inclinada.
    impacto: {
      lineas: true,
      cabecera: function(ctx, d, lf, lz){
        var M = M_H, sk = 0.2, wl = logoArriba(ctx, lf, 320), xN = M + 44, wN = LW - xN - (wl ? wl + 30 : M);
        var n = ajustar(ctx, d.nombre.toUpperCase(), wN - 20, [80, 74, 68, 62, 56, 50], 2, 900), lh = Math.round(n.tam * 0.98);
        var y = SEGURO_ARRIBA, hN = n.rs.length * lh, capN = altoMay(ctx, 'H', 900, n.tam);
        barra(ctx, M, y + (n.tam - capN) * 0.55, 15, hN - (n.tam - capN) * 0.7);
        for(var i = 0; i < n.rs.length; i++) texto(ctx, n.rs[i], xN, y + i * lh, { peso: 900, tam: n.tam, skew: sk, esp: -0.5, sombra: 0.3 + 0.3 * lz });
        y += hN + 12;
        var s = 'Local ' + d.local + ' · Feria del Litoral', tp = 34, wp = ancho(ctx, s, 500, tp) + 52;
        ctx.save(); caja(ctx, M + 10, y, wp, 62, 16); ctx.fillStyle = 'rgba(14,10,18,.78)'; ctx.fill(); ctx.restore();
        texto(ctx, s, M + 36, y + 13, { peso: 500, tam: tp });
        return y + 62;
      },
      bloque: function(ctx, d, y0, dib, lz){
        var M = M_H, CW = LW - 2 * M, y = y0, i, sk = 0.2, xT = M + 46;
        // Dos renglones en cursiva, como «Camiseta de fútbol / Calidad Premium»: el título y una frase corta de la descripción.
        var t = ajustar(ctx, d.titulo, CW - 70, [62, 58, 54, 50, 46], 2, 700), tam = t.tam, rs = t.rs.slice();
        // «Short Algodón ¡Nuevo Ingreso!» → un renglón para el producto y otro para la frase, como en la referencia.
        var pt = d.titulo.split(/\s+(?=¡)/);
        if(pt.length === 2 && rs.length === 2){
          var t2 = ajustar(ctx, pt[0], CW - 70, [62, 58, 54, 50, 46], 1, 700);
          ctx.save(); ctx.font = fuente(700, t2.tam);
          if(t2.rs.length === 1 && ctx.measureText(pt[1]).width <= CW - 70){ tam = t2.tam; rs = [pt[0], pt[1]]; t = { rs: [pt[0]] }; }
          ctx.restore();
        }
        if(rs.length < 2){
          var fr = fraseCorta(ctx, d.desc, CW - 70, 600, [tam]);
          if(fr) rs.push(fr);
        }
        var lh = Math.round(tam * 1.1), hT = rs.length * lh, capT = altoMay(ctx, 'H', 700, tam);
        if(dib){
          barra(ctx, M + 4, y + (tam - capT) * 0.6, 13, hT - (tam - capT) * 0.75);
          for(i = 0; i < rs.length; i++) texto(ctx, rs[i], xT, y + i * lh, { peso: i < t.rs.length ? 700 : 600, tam: tam, skew: sk, sombra: 0.35 + 0.3 * lz });
        }
        y += hT;
        if(d.talles){
          var tl = ajustar(ctx, 'Talles: ' + d.talles, CW - 70, [30, 28, 26], 1, 600);
          if(dib) texto(ctx, tl.rs[0], xT, y + 10, { peso: 600, tam: tl.tam, color: 'rgba(255,255,255,.88)', sombra: 0.35 });
          y += tl.tam + 16;
        }
        y += 26;
        // Precio: lo más grande de la historia, en etiqueta fucsia inclinada con degradé
        var num = '$' + numeroPrecio(d.precio), tp = 196;
        while(tp > 90 && ancho(ctx, num, 900, tp, null, -tp * 0.03) + 190 > CW + 10) tp -= 6;
        var cap = altoMay(ctx, '0', 900, tp), padY = Math.round(tp * 0.21), hE = Math.round(cap + 2 * padY), wTx = ancho(ctx, num, 900, tp, null, -tp * 0.03);
        var wE = Math.min(CW + 30, wTx + 170), sE = hE * 0.2, xE = M - 20;
        var a = antesTxt(d);
        if(a){
          if(dib) tachado(ctx, a, xE + sE + 6, y, { peso: 600, tam: 32, color: 'rgba(255,255,255,.88)', sombra: 0.4 }, HF.fucsia);
          y += 32 + 12;
        }
        if(dib){
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
          var g = ctx.createLinearGradient(xE, 0, xE + wE, 0);
          g.addColorStop(0, HF.fucsiaOsc); g.addColorStop(0.2, HF.fucsia); g.addColorStop(0.72, HF.fucsiaClaro); g.addColorStop(1, HF.fucsia);
          etiqueta(ctx, xE, y, wE, hE, sE, 12); ctx.fillStyle = g; ctx.fill();
          ctx.shadowColor = 'transparent';
          var g2 = ctx.createLinearGradient(0, y, 0, y + hE);
          g2.addColorStop(0, 'rgba(255,255,255,.22)'); g2.addColorStop(0.45, 'rgba(255,255,255,0)'); g2.addColorStop(1, 'rgba(0,0,0,.14)');
          etiqueta(ctx, xE, y, wE, hE, sE, 12); ctx.fillStyle = g2; ctx.fill();
          ctx.restore();
          ctx.save(); ctx.font = fuente(900, tp); espaciar(ctx, -tp * 0.03); ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'alphabetic';
          ctx.shadowColor = 'rgba(90,0,30,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
          var xb = xE + (wE - wTx) / 2 + sE * 0.15, yb = y + padY + cap;
          ctx.translate(xb, yb); ctx.transform(1, 0, -sk, 1, 0, 0); ctx.fillText(num, 0, 0); ctx.restore();
        }
        y += hE + 46;
        // Encontralo en el [Local N]
        var tc = 40, s1 = 'Encontralo en el', s2 = 'Local ' + d.local, w1 = ancho(ctx, s1, 600, tc), w2 = ancho(ctx, s2, 700, 46), hT2 = 72;
        if(dib){
          pin(ctx, M + 2, y + 10, 52, HF.fucsia);
          texto(ctx, s1, M + 58, y + (hT2 - tc) / 2 - 2, { peso: 600, tam: tc, skew: sk, sombra: 0.35 });
          var xt = M + 58 + w1 + 20;
          ctx.save(); etiqueta(ctx, xt, y, w2 + 60, hT2, hT2 * 0.2, 10); ctx.fillStyle = 'rgba(16,12,20,.75)'; ctx.fill();
          ctx.lineWidth = 4; ctx.strokeStyle = HF.fucsia; ctx.stroke(); ctx.restore();
          texto(ctx, s2, xt + 30 + hT2 * 0.1, y + (hT2 - 46) / 2 - 2, { peso: 700, tam: 46 });
        }
        y += hT2;
        return y;
      }
    },
    // 2) Premium Editorial: letra recta y fina, mucho aire, el fucsia solo como detalle.
    premium: {
      lineas: false,
      cabecera: function(ctx, d, lf, lz){
        var M = M_H + 8, wl = logoArriba(ctx, lf, 250), xN = M + 26, wN = LW - xN - (wl ? wl + 50 : M);
        var n = ajustarEsp(ctx, d.nombre.toUpperCase(), wN, [44, 40, 36, 33, 30], 2, 700, null, 6), lh = Math.round(n.tam * 1.16);
        var y = SEGURO_ARRIBA + 4, hN = n.rs.length * lh;
        for(var i = 0; i < n.rs.length; i++) texto(ctx, n.rs[i], xN, y + i * lh, { peso: 700, tam: n.tam, esp: 6, sombra: 0.2 + 0.3 * lz });
        var s = 'Local ' + d.local + ' · Feria del Litoral', yS = y + hN + 12;
        texto(ctx, s, xN, yS, { peso: 400, tam: 29, esp: 1, color: 'rgba(255,255,255,.88)', sombra: 0.2 + 0.3 * lz });
        ctx.save(); ctx.fillStyle = HF.fucsia; ctx.fillRect(M, y + 4, 5, yS + 29 - y - 2); ctx.restore();
        return yS + 34;
      },
      bloque: function(ctx, d, y0, dib, lz){
        var M = M_H + 8, CW = LW - 2 * M, y = y0, i;
        if(dib){ ctx.save(); ctx.fillStyle = HF.fucsia; ctx.fillRect(M, y, 64, 5); ctx.restore(); }
        y += 5 + 30;
        var t = ajustar(ctx, d.titulo, CW, [54, 50, 46, 42, 40], 2, 600), lh = Math.round(t.tam * 1.15);
        for(i = 0; i < t.rs.length; i++) if(dib) texto(ctx, t.rs[i], M, y + i * lh, { peso: 600, tam: t.tam, sombra: 0.25 + 0.3 * lz });
        y += t.rs.length * lh + 14;
        var ds = descCorta(ctx, d.desc, CW, [31, 30, 29, 28], 400, 2), lhD = Math.round(ds.tam * 1.42);
        for(i = 0; i < ds.rs.length; i++) if(dib) texto(ctx, ds.rs[i], M, y + i * lhD, { peso: 400, tam: ds.tam, color: 'rgba(255,255,255,.86)', sombra: 0.3 + 0.3 * lz });
        y += ds.rs.length * lhD;
        if(d.talles){
          y += 12;
          var tl = ajustarEsp(ctx, ('Talles ' + d.talles).toUpperCase(), CW, [24, 22], 1, 500, null, 3);
          if(dib) texto(ctx, tl.rs[0], M, y, { peso: 500, tam: tl.tam, esp: 3, color: 'rgba(255,255,255,.78)', sombra: 0.3 });
          y += tl.tam + 4;
        }
        y += 38;
        // Precio grande y limpio: «$» chico arriba, números grandes
        var num = numeroPrecio(d.precio), tp = 176;
        while(tp > 80 && ancho(ctx, num, 800, tp, null, -tp * 0.035) + tp * 0.5 > CW * 0.86) tp -= 6;
        var cap = altoMay(ctx, '0', 800, tp), ts = Math.round(tp * 0.42), capS = altoMay(ctx, '$', 600, ts);
        if(dib){
          ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#ffffff';
          ctx.shadowColor = 'rgba(0,0,0,' + (0.25 + 0.3 * lz) + ')'; ctx.shadowBlur = 16;
          ctx.font = fuente(600, ts); var wS = ctx.measureText('$').width; ctx.fillText('$', M, y + capS);
          ctx.font = fuente(800, tp); espaciar(ctx, -tp * 0.035); ctx.fillText(num, M + wS + tp * 0.06, y + cap);
          var wN2 = ctx.measureText(num).width; ctx.restore();
          var a = antesTxt(d), xa = M + wS + tp * 0.06 + wN2 + 30;
          if(a && xa + ancho(ctx, a, 400, 30) <= LW - M) tachado(ctx, a, xa, y + cap - 32, { peso: 400, tam: 30, color: 'rgba(255,255,255,.75)' }, HF.fucsia);
          else if(a) tachado(ctx, a, M, y + cap + 18, { peso: 400, tam: 30, color: 'rgba(255,255,255,.75)' }, HF.fucsia);
        }
        y += cap + (d.antes ? 60 : 0) + 46;
        // Llamada a la acción discreta
        if(dib){
          pin(ctx, M, y, 36, HF.fucsia);
          texto(ctx, 'Encontralo en el local ' + d.local, M + 42, y + 3, { peso: 500, tam: 31, esp: 0.5, sombra: 0.3 });
        }
        y += 40;
        return y;
      }
    },
    // 3) Urban: condensada y deportiva, cursiva marcada, franjas fucsia de velocidad.
    urban: {
      lineas: 'rectas',
      cabecera: function(ctx, d, lf, lz){
        var M = M_H, sk = 0.24, wl = logoArriba(ctx, lf, 280), wN = LW - M - (wl ? wl + 40 : M) - 20;
        var n = ajustarEsp(ctx, d.nombre.toUpperCase(), wN, [112, 100, 90, 80, 72, 64], 2, 400, FUENTE_PRECIO, 1), lh = Math.round(n.tam * 0.92);
        var y = SEGURO_ARRIBA - 4;
        for(var i = 0; i < n.rs.length; i++) texto(ctx, n.rs[i], M, y + i * lh, { peso: 400, tam: n.tam, fam: FUENTE_PRECIO, esp: 1, skew: sk, sombra: 0.25 + 0.3 * lz });
        y += n.rs.length * lh + 12;
        var s = ('Local ' + d.local + ' · Feria del Litoral').toUpperCase(), ts = 24, ws = ancho(ctx, s, 800, ts, null, 3);
        ctx.save(); ctx.fillStyle = HF.fucsia; etiqueta(ctx, M - 4, y, ws + 48, 50, 10, 4); ctx.fill(); ctx.restore();
        texto(ctx, s, M + 20, y + 13, { peso: 800, tam: ts, esp: 3 });
        return y + 50;
      },
      bloque: function(ctx, d, y0, dib, lz){
        var M = M_H, CW = LW - 2 * M, y = y0, i, sk = 0.24;
        // franjas de velocidad
        if(dib){ ctx.save(); ctx.fillStyle = HF.fucsia; for(i = 0; i < 3; i++){ etiqueta(ctx, M + i * 34, y, 22, 40, 10, 0); ctx.fill(); } ctx.restore(); }
        y += 40 + 18;
        var t = ajustarEsp(ctx, d.titulo.toUpperCase(), CW - 30, [104, 96, 88, 80, 72, 66], 2, 400, FUENTE_PRECIO, 1), lh = Math.round(t.tam * 0.94);
        for(i = 0; i < t.rs.length; i++) if(dib) texto(ctx, t.rs[i], M, y + i * lh, { peso: 400, tam: t.tam, fam: FUENTE_PRECIO, esp: 1, skew: sk, sombra: 0.3 + 0.3 * lz });
        y += t.rs.length * lh;
        var ds = descCorta(ctx, d.desc, CW - 10, [29, 28, 27], 500, 1);
        if(ds.rs.length && /(…|\.\.\.)$/.test(ds.rs[0])){ var fc = fraseCorta(ctx, d.desc, CW - 10, 500, [29, 28, 27]); ds = fc ? { tam: 28, rs: [fc] } : { tam: 28, rs: [] }; }
        if(ds.rs.length){
          y += 10;
          if(dib) texto(ctx, ds.rs[0], M + 4, y, { peso: 500, tam: ds.tam, color: 'rgba(255,255,255,.88)', sombra: 0.35 + 0.3 * lz });
          y += ds.tam + 6;
        }
        if(d.talles){
          y += 12;
          var tl = ajustarEsp(ctx, ('Talles: ' + d.talles).toUpperCase(), CW, [26, 24, 22], 1, 700, null, 2);
          if(dib) texto(ctx, tl.rs[0], M + 4, y, { peso: 700, tam: tl.tam, esp: 2, color: 'rgba(255,255,255,.86)', sombra: 0.3 });
          y += tl.tam + 4;
        }
        y += 30;
        var a = antesTxt(d);
        if(a){ if(dib) tachado(ctx, a.toUpperCase(), M + 6, y, { peso: 700, tam: 30, esp: 1, color: 'rgba(255,255,255,.85)', sombra: 0.35 }, HF.fucsia); y += 30 + 12; }
        // Precio en letra condensada gigante, con sombra fucsia corrida
        var num = '$' + numeroPrecio(d.precio), tp = 300;
        while(tp > 120 && ancho(ctx, num, 400, tp, FUENTE_PRECIO, 2) + tp * 0.3 > CW) tp -= 8;
        var cap = altoMay(ctx, '0', 400, tp, FUENTE_PRECIO);
        if(dib){
          [[HF.fucsia, 10, 8], ['#ffffff', 0, 0]].forEach(function(c){
            ctx.save(); ctx.font = fuente(400, tp, FUENTE_PRECIO); espaciar(ctx, 2); ctx.fillStyle = c[0]; ctx.textBaseline = 'alphabetic';
            if(!c[1]){ ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 12; }
            ctx.translate(M + c[1] + cap * sk, y + cap + c[2]); ctx.transform(1, 0, -sk, 1, 0, 0); ctx.fillText(num, 0, 0); ctx.restore();
          });
        }
        y += cap + 8 + 44;
        // Llamada a la acción
        var tc = 30, s = ('Encontralo en el local ' + d.local).toUpperCase();
        if(dib){
          ctx.save(); ctx.fillStyle = HF.fucsia; etiqueta(ctx, M, y + 2, 34, 36, 10, 0); ctx.fill(); ctx.restore();
          texto(ctx, s, M + 52, y + 5, { peso: 800, tam: tc, esp: 3, skew: 0.12, sombra: 0.35 });
        }
        y += 40;
        return y;
      }
    },
    // 4) Navideño: sutil, como el Premium pero con dorado, nieve suave y una guirnalda de luces abajo.
    navidad: {
      lineas: false,
      adorno: function(ctx, W, H){ nieve(ctx, W, H); marcoOro(ctx, W, H); guirnalda(ctx, W, H); },
      cabecera: function(ctx, d, lf, lz){
        var M = M_H + 8, wl = logoArriba(ctx, lf, 250), xN = M + 26, wN = LW - xN - (wl ? wl + 50 : M);
        var n = ajustarEsp(ctx, d.nombre.toUpperCase(), wN, [44, 40, 36, 33, 30], 2, 700, null, 6), lh = Math.round(n.tam * 1.16);
        var y = SEGURO_ARRIBA + 4, hN = n.rs.length * lh;
        for(var i = 0; i < n.rs.length; i++) texto(ctx, n.rs[i], xN, y + i * lh, { peso: 700, tam: n.tam, esp: 6, sombra: 0.25 + 0.3 * lz });
        var s = 'Local ' + d.local + ' · Feria del Litoral', yS = y + hN + 12;
        texto(ctx, s, xN, yS, { peso: 400, tam: 29, esp: 1, color: 'rgba(255,255,255,.88)', sombra: 0.25 + 0.3 * lz });
        var g = ctx.createLinearGradient(0, y, 0, yS + 29);
        g.addColorStop(0, HF.oro); g.addColorStop(1, HF.oroOsc);
        ctx.save(); ctx.fillStyle = g; ctx.fillRect(M, y + 4, 5, yS + 29 - y - 2); ctx.restore();
        return yS + 34;
      },
      bloque: function(ctx, d, y0, dib, lz){
        var M = M_H + 8, CW = LW - 2 * M, y = y0, i;
        // «Felices Fiestas» chico, en dorado, entre dos destellos
        var ff = 'FELICES FIESTAS', tf = 26, wf = ancho(ctx, ff, 700, tf, null, 6), hp = 58, wp = wf + 120;
        if(dib){
          ctx.save(); caja(ctx, M, y, wp, hp, hp / 2); ctx.fillStyle = 'rgba(16,10,14,.62)'; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = HF.oro; ctx.stroke(); ctx.restore();
          acebo(ctx, M + 46, y + hp / 2 + 2, 0.82);
          texto(ctx, ff, M + 86, y + (hp - tf) / 2 + 1, { peso: 700, tam: tf, esp: 6, color: HF.oro });
          estrella(ctx, M + wp + 24, y + hp / 2, 14, HF.oro);
          estrella(ctx, M + wp + 50, y + hp / 2 - 14, 8, HF.oro, 0.8);
        }
        y += hp + 26;
        var t = ajustar(ctx, d.titulo, CW, [54, 50, 46, 42, 40], 2, 600), lh = Math.round(t.tam * 1.15);
        for(i = 0; i < t.rs.length; i++) if(dib) texto(ctx, t.rs[i], M, y + i * lh, { peso: 600, tam: t.tam, sombra: 0.25 + 0.3 * lz });
        y += t.rs.length * lh + 14;
        var ds = descCorta(ctx, d.desc, CW, [31, 30, 29, 28], 400, 2), lhD = Math.round(ds.tam * 1.42);
        for(i = 0; i < ds.rs.length; i++) if(dib) texto(ctx, ds.rs[i], M, y + i * lhD, { peso: 400, tam: ds.tam, color: 'rgba(255,255,255,.86)', sombra: 0.3 + 0.3 * lz });
        y += ds.rs.length * lhD;
        if(d.talles){
          y += 12;
          var tl = ajustarEsp(ctx, ('Talles ' + d.talles).toUpperCase(), CW, [24, 22], 1, 500, null, 3);
          if(dib) texto(ctx, tl.rs[0], M, y, { peso: 500, tam: tl.tam, esp: 3, color: 'rgba(255,255,255,.78)', sombra: 0.3 });
          y += tl.tam + 4;
        }
        y += 38;
        // Precio: «$» dorado chico arriba, números grandes en blanco
        var num = numeroPrecio(d.precio), tp = 176;
        while(tp > 80 && ancho(ctx, num, 800, tp, null, -tp * 0.035) + tp * 0.5 > CW * 0.86) tp -= 6;
        var cap = altoMay(ctx, '0', 800, tp), ts = Math.round(tp * 0.42), capS = altoMay(ctx, '$', 600, ts);
        if(dib){
          ctx.save(); ctx.textBaseline = 'alphabetic';
          ctx.shadowColor = 'rgba(0,0,0,' + (0.25 + 0.3 * lz) + ')'; ctx.shadowBlur = 16;
          ctx.font = fuente(600, ts); ctx.fillStyle = HF.oro; var wS = ctx.measureText('$').width; ctx.fillText('$', M, y + capS);
          ctx.font = fuente(800, tp); espaciar(ctx, -tp * 0.035); ctx.fillStyle = '#ffffff'; ctx.fillText(num, M + wS + tp * 0.06, y + cap);
          var wN2 = ctx.measureText(num).width; ctx.restore();
          var a = antesTxt(d), xa = M + wS + tp * 0.06 + wN2 + 30;
          if(a && xa + ancho(ctx, a, 400, 30) <= LW - M) tachado(ctx, a, xa, y + cap - 32, { peso: 400, tam: 30, color: 'rgba(255,255,255,.75)' }, HF.fucsia);
          else if(a) tachado(ctx, a, M, y + cap + 18, { peso: 400, tam: 30, color: 'rgba(255,255,255,.75)' }, HF.fucsia);
        }
        y += cap + (d.antes ? 60 : 0) + 46;
        if(dib){
          pin(ctx, M, y, 36, HF.oro);
          texto(ctx, 'Encontralo en el local ' + d.local, M + 42, y + 3, { peso: 500, tam: 31, esp: 0.5, sombra: 0.3 });
        }
        y += 40;
        return y;
      }
    }
  };

  function dibujarHistoria(it, img, logoFeria, estilo, fmt){
    var md = medidasIG(fmt);
    var D = DISENO_H[estilo] || DISENO_H.impacto;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    if(!ctx) return Promise.reject(new Error('canvas'));
    cv.width = ANCHO; cv.height = md.alto;
    LS = md.LS; LW = md.LW; LH = md.LH;
    var W = LW, H = LH, PISO = md.PISO;
    try{
    ctx.setTransform(LS, 0, 0, LS, 0, 0);
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    var d = datosHistoria(it);
    var alto = D.bloque(ctx, d, 0, false, 0.5), arriba = Math.round(PISO - alto);
    var r = recorteUtil(img), sub = sujetoDe(img, r), perfil = perfilProducto(it.p);
    ctx.fillStyle = HF.tinta; ctx.fillRect(0, 0, W, H);
    ponerFoto(ctx, img, r, sub, perfil, { a: SEGURO_ARRIBA + 200, b: arriba });
    // Contraste según la foto: cuanto más clara la zona del texto, más se oscurece el degradé.
    var lzA = luz(ctx, 0, SEGURO_ARRIBA + 200), lzB = luz(ctx, arriba - 40, PISO - arriba + 40);
    // Foto con mucho detalle (afiche, local, ambiente): más oscuro detrás del texto para que se lea igual.
    var aA = 0.42 + 0.36 * lzA, k1 = Math.min(0.9, 0.5 + 0.38 * lzB);
    if(!sub.liso){ aA = Math.max(aA, 0.66); k1 = Math.max(k1, 0.8); }
    var k2 = Math.min(0.95, k1 + 0.14);
    degrade(ctx, 0, SEGURO_ARRIBA + 380, aA, 0);
    degrade(ctx, arriba - 380, arriba + 60, 0, k1);
    degrade(ctx, arriba + 60, H, k1, k2);
    if(D.lineas) lineasLuz(ctx, W, H, D.lineas === 'rectas');
    if(D.adorno) D.adorno(ctx, W, H);
    D.cabecera(ctx, d, logoFeria, lzA);
    D.bloque(ctx, d, arriba, true, lzB);
    } finally { LS = 1; LW = ANCHO; LH = 1920; }
    return new Promise(function(res, rej){
      cv.toBlob(function(b){ cv.width = 0; cv.height = 0; if(b) res(b); else rej(new Error('jpg')); }, 'image/jpeg', 0.95);
    });
  }
  function imagenIG(it, fmt, estilo){
    var hist = fmt === 'historia' || fmt === 'feed', est = hist ? (estiloValido(estilo) || estiloHistoria()) : '';
    var k = it.key + '|' + fmt + (hist ? '|' + est : ''), f = firmaDe(it) + fmt + est, c = ST.ig[k];
    if(c && c.firma === f && !c.error) return c;
    c = { firma: f, blob: null, error: false };
    c.prom = (hist
      ? Promise.all([fotoHistoria(it.p), cargarLogoFeria(), fuentesListas()]).then(function(r){
          if(!r[0]) throw new Error('sin foto');
          return dibujarHistoria(it, r[0], r[1], est, fmt);
        })
      : Promise.all([precargarImg(it.p), cargarLogo(), fuentesListas()]).then(function(r){
          if(!r[0]) throw new Error('sin foto');
          return dibujarIG(fmt, it, r[0], r[1]);
        })
    ).then(function(b){ c.blob = b; return b; }, function(e){ c.error = true; throw e; });
    c.prom.then(null, function(){});
    ST.ig[k] = c;
    return c;
  }
  function esCelular(){ return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

  // Botones «Historia» y «Feed»
  window.scInstagram = function(key, fmt, btn){
    var it = item(key); if(!it) return;
    if(fmt === 'historia' || fmt === 'feed') return abrirVistaHistoria(it, fmt);
    enviarIG(it, fmt, btn);
  };
  function enviarIG(it, fmt, btn, estilo){
    var feed = fmt === 'feed', c = imagenIG(it, fmt, estilo);
    var nombre = nombreAnuncio(it).replace(/\.png$/, '') + '-instagram-' + fmt + '.jpg';
    var copia = feed ? copiarTexto(textoFinal(it)) : Promise.resolve(true);
    function archivo(b){ return (window.File && navigator.share && navigator.canShare) ? (function(f){ return navigator.canShare({ files: [f] }) ? f : null; })(new File([b], nombre, { type: 'image/jpeg' })) : null; }
    function bajar(b, ok){
      descargarBlob(b, nombre);
      aviso('Para subirla a Instagram usá el celular. Te descargamos la imagen' + (feed ? (ok ? ' y copiamos el texto.' : '.') : '.'));
    }
    function compartir(b, ok){
      var f = esCelular() ? archivo(b) : null;
      if(!f) return bajar(b, ok);
      navigator.share({ files: [f] }).then(function(){}, function(e){
        if(e && e.name === 'AbortError') return;
        if(e && e.name === 'NotAllowedError') aviso('La imagen ya está lista. Tocá «' + (feed ? 'Feed' : 'Historia') + '» de nuevo.');
        else bajar(b, ok);
      });
      if(feed) aviso(ok ? 'Texto copiado ✅ Elegí Instagram → Feed y pegalo en el pie de foto.' : 'Elegí Instagram → Feed. El texto no se copió solo: copialo con «Copiar texto».');
      else aviso('Elegí Instagram → Historias.');
    }
    if(c.blob && esIphone()){ compartir(c.blob, true); copia.then(function(ok){ if(feed && !ok) aviso('El texto no se copió solo: usá «Copiar texto».'); }); return; }
    if(!c.blob){ marcar(btn, '⏳ Preparando…'); aviso('Preparando la imagen…'); }
    Promise.all([c.prom, copia]).then(function(r){
      if(btn && btn._orig) marcar(btn, btn._orig);
      compartir(r[0], r[1]);
    }, function(){ if(btn && btn._orig) marcar(btn, btn._orig); aviso('No pudimos armar la imagen de este producto. Usá Copiar texto y Foto original.'); });
  }
  window.scImagenIGDePrueba = function(key, fmt, estilo){ var it = item(key); return it ? imagenIG(it, fmt || 'historia', estilo).prom : Promise.reject(new Error('no')); };

  // ===== Vista previa de la historia: se elige el estilo y se comparte =====
  var VH = null;
  // La misma vista previa sirve para la Historia (1080 × 1920) y para el Feed (1080 × 1350).
  function abrirVistaHistoria(it, fmt){
    cerrarVistaHistoria();
    fmt = fmt === 'feed' ? 'feed' : 'historia';
    var feed = fmt === 'feed';
    VH = { it: it, fmt: fmt, estilo: estiloHistoria(), urls: {} };
    var v = document.createElement('div'); v.id = 'scHist';
    v.innerHTML = '<div class="sc-hv-box">' +
      '<div class="sc-hv-top"><b>' + (feed ? 'Tu publicación para el Feed' : 'Tu historia de Instagram') + '</b><button class="sc-x sc-hv-x" onclick="scCerrarHistoria()" aria-label="Cerrar">✕</button></div>' +
      '<div class="sc-hv-prev' + (feed ? ' sc-hv-feed' : '') + '"><img id="scHvImg" alt=""><div class="sc-hv-load" id="scHvLoad">Armando la imagen…</div></div>' +
      '<div class="sc-hv-est">' + ESTILOS_H.map(function(e){
        return '<button class="sc-hv-op" data-est="' + e.id + '" onclick="scEstiloHistoria(\'' + e.id + '\')">' + esc(e.nombre) + '<small>' + esc(e.sub) + '</small></button>';
      }).join('') + '</div>' +
      '<button class="sc-btn sc-btn-ig sc-hv-share" id="scHvShare" onclick="scCompartirHistoria(this)">' + (feed ? '🖼️ Compartir en el Feed' : '📱 Compartir en Historia') + '</button>' +
      '<div class="sc-hv-tip">Tocá un estilo para cambiarlo antes de compartir.' + (feed ? ' Al compartir se copia el texto para pegarlo en el pie de foto.' : '') + '</div>' +
    '</div>';
    v.addEventListener('click', function(e){ if(e.target === v) cerrarVistaHistoria(); });
    document.body.appendChild(v);
    mostrarEstilo(VH.estilo);
    // Deja listos los otros dos estilos, así cambiar es instantáneo.
    var otros = ESTILOS_H.map(function(e){ return e.id; }).filter(function(id){ return id !== VH.estilo; });
    imagenIG(it, fmt, VH.estilo).prom.then(null, function(){}).then(function(){
      return otros.reduce(function(pr, id){ return pr.then(function(){ if(VH && VH.it === it) return imagenIG(it, fmt, id).prom.then(null, function(){}); }); }, Promise.resolve());
    });
  }
  function mostrarEstilo(id){
    if(!VH) return;
    VH.estilo = id; guardarEstilo(id);
    var ops = document.querySelectorAll('#scHist .sc-hv-op');
    for(var i = 0; i < ops.length; i++) ops[i].className = 'sc-hv-op' + (ops[i].getAttribute('data-est') === id ? ' sel' : '');
    var img = document.getElementById('scHvImg'), load = document.getElementById('scHvLoad'), it = VH.it, c = imagenIG(it, VH.fmt, id);
    function pintar(b){
      if(!VH || VH.it !== it || VH.estilo !== id) return;
      if(!VH.urls[id]) VH.urls[id] = URL.createObjectURL(b);
      img.src = VH.urls[id]; img.style.visibility = 'visible'; load.style.display = 'none';
    }
    if(c.blob) return pintar(c.blob);
    load.textContent = 'Armando la imagen…'; load.style.display = 'flex';
    c.prom.then(pintar, function(){ if(VH && VH.estilo === id){ load.textContent = 'No pudimos armar la imagen de este producto.'; img.style.visibility = 'hidden'; } });
  }
  function cerrarVistaHistoria(){
    var v = document.getElementById('scHist'); if(v && v.parentNode) v.parentNode.removeChild(v);
    if(VH) Object.keys(VH.urls).forEach(function(k){ try{ URL.revokeObjectURL(VH.urls[k]); }catch(e){} });
    VH = null;
  }
  window.scCerrarHistoria = cerrarVistaHistoria;
  window.scEstiloHistoria = function(id){ if(estiloValido(id)) mostrarEstilo(id); };
  window.scCompartirHistoria = function(btn){ if(VH) enviarIG(VH.it, VH.fmt, btn, VH.estilo); };

  // Solo para la página de prueba: qué se verificó en la última imagen armada (no expone datos de nadie).
  window.scDiagnostico = function(b){ return (b && b.diag) || ST.ultimaVerif || null; };
  window.scImagenDePrueba = function(key){ var it = item(key); return it ? anuncio(it).prom : Promise.reject(new Error('no')); };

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
        '<button class="sc-btn sc-btn-pub" onclick="scCopiar(' + kJs + ',this)">📋 Copiar publicidad</button>' +
        (it.tipo === 'e' ? '<button class="sc-btn sc-btn-del" onclick="scBorrar(' + esc(JSON.stringify(it.ex.id)) + ')"' + (ST.borrando[it.ex.id] ? ' disabled' : '') + ' aria-label="Eliminar">🗑️</button>' : '') +
      '</div>' +
      '<div class="sc-acc4">' +
        '<button class="sc-mini" onclick="scCopiarTexto(' + kJs + ',this)"><i>📝</i>Copiar texto</button>' +
        '<button class="sc-mini" onclick="scDescargar(' + kJs + ',this)"><i>⬇️</i>Descargar imagen</button>' +
        '<button class="sc-mini sc-mini-sh" onclick="scCompartir(' + kJs + ',this)"><i>📲</i>Compartir</button>' +
        '<button class="sc-mini" onclick="scFoto(' + kJs + ')"><i>🖼️</i>Foto original</button>' +
      '</div>' +
      '<div class="sc-ig">' +
        '<span class="sc-ig-t"><i>📸</i>Instagram</span>' +
        '<button class="sc-btn sc-btn-ig" onclick="scInstagram(' + kJs + ',\'historia\',this)">📱 Historia</button>' +
        '<button class="sc-btn sc-btn-ig" onclick="scInstagram(' + kJs + ',\'feed\',this)">🖼️ Feed</button>' +
      '</div>' +
    '</div>';
  }

  // ===== Cupo semanal =====
  // Con 999 o más en portal_config "ia_cupo_semanal" se considera sin límite: no se muestra cupo ni barra.
  var SIN_LIMITE = 999;
  function sinLimite(){ return !!ST.cupo && (Number(ST.cupo.limite) || 0) >= SIN_LIMITE; }
  function disponibles(){ var c = ST.cupo; if(sinLimite()) return Infinity; return c ? Math.max(0, (Number(c.limite) || 0) - (Number(c.usadas) || 0)) : 0; }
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
    if(sinLimite()) return 'Podés generar todas las publicaciones que quieras.';
    if(lim <= 0) return 'Esta semana no hay publicaciones con IA disponibles.';
    if(disp <= 0) return 'Utilizaste tus ' + lim + ' publicaciones de esta semana.';
    return 'Tenés ' + disp + ' de ' + lim + ' publicaci' + (lim === 1 ? 'ón disponible' : 'ones disponibles') + ' esta semana.';
  }
  function bloqueCupo(){
    if(ST.cupoEstado === 'cargando') return '<div class="sc-cupo"><div class="sc-cupo-tx">Revisando tus publicaciones disponibles…</div></div>';
    if(!ST.cupo) return '<div class="sc-cupo"><div class="sc-cupo-tx">Las publicaciones a pedido todavía no están activadas.</div></div>';
    if(sinLimite()) return '<div class="sc-cupo"><div class="sc-cupo-tx">' + esc(textoCupo()) + '</div></div>';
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
      repintarGuia();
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
    if(!local || !clave || !window.fetch){ ST.cupoEstado = 'listo'; pintarPublicaciones(); prepararAnuncios(); return; }
    ST.pidiendo = true; pintarPublicaciones();
    api({ local: local, clave: clave }).then(function(j){
      ST.pidiendo = false;
      if(j && j.ok && Array.isArray(j.items)){
        j.items.forEach(function(it){ if(it && it.ia && it.titulo && it.descripcion) ST.pubs[String(it.producto_id)] = { titulo: it.titulo, descripcion: it.descripcion, cta: it.cta || CTA_BASE, ia: true }; });
      }
      leerCupo(j || {});
      if(ST.cupoEstado === 'cargando') ST.cupoEstado = 'listo';
      prepararAnuncios();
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
    var p = buscar(id); if(p) precargarImg(p);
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
        prepararAnuncios();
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
    if(!window.confirm(sinLimite() ? '¿Eliminar esta publicación?' : '¿Eliminar esta publicación? Eliminarla no devuelve el cupo de la semana.')) return;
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

  // Primera fila: publicar directo en Marketplace. El enlace y si se muestra o no se configuran
  // en El Encargado (portal_config "marketplace_acceso"); acá no queda ninguna URL fija.
  function urlMarket(u){
    var s = String(u || '').trim();
    if(s && !/^https?:\/\//i.test(s)) s = 'https://' + s;
    var m = s.match(/^https?:\/\/((?:www\.|m\.|web\.|mbasic\.)?facebook\.com)(\/[^\s#]*)?(?:#.*)?$/i);
    if(!m) return '';
    var p = m[2] || '/';
    if(/[<>"'\\]/.test(p)) return '';
    return 'https://' + m[1].toLowerCase() + p;
  }
  // Botón "Abrir" de Marketplace: abre el enlace https configurado tal cual, con el mismo mecanismo
  // que los grupos (Android: pide la app de Facebook; iPhone: el enlace https lo abre la app).
  window.scMarket = function(ev, a){
    var ahora = Date.now();
    if(ST.ultGrupo && ahora - ST.ultGrupo < 2500){ if(ev) ev.preventDefault(); return false; }
    ST.ultGrupo = ahora;
    var url = urlMarket(a && a.getAttribute('href'));
    if(!url){ if(ev) ev.preventDefault(); return false; }
    if(esAndroid()){
      if(ev) ev.preventDefault();
      window.location.href = 'intent://' + url.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
      return false;
    }
    return true;
  };
  // En iPhone el enlace va sin pestaña nueva: es igual a tocar el enlace suelto, que es lo que abre la app.
  function esIOS(){ var ua = navigator.userAgent || ''; return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function filaMarket(){
    var mk = ST.market;
    if(!mk || !mk.url) return '';
    return '<div class="sc-row sc-row-mk"><div class="sc-gico sc-gico-mk">🛒</div>' +
      '<div class="sc-rtx"><b>PUBLICÁ DIRECTO EN MARKETPLACE</b><span>Abrí Facebook Marketplace y cargá tu producto</span></div>' +
      '<a class="sc-btn sc-btn-fb" href="' + esc(mk.url) + '"' + (esIOS() ? '' : ' target="_blank"') + ' rel="noopener" onclick="return scMarket(event,this)">Abrir</a>' +
    '</div>';
  }
  function cargarMarket(){
    if(ST.market !== undefined && ST.market !== 'cargando'){ pintarGrupos(); return; }
    if(ST.market === 'cargando') return;
    ST.market = 'cargando';
    function listo(v){ ST.market = v; pintarGrupos(); }
    try{
      if(typeof _sb === 'undefined') return listo(null);
      _sb.from('portal_config').select('valor').eq('clave', 'marketplace_acceso').maybeSingle().then(function(r){
        var out = null;
        try{
          var v = r && r.data && r.data.valor;
          var o = typeof v === 'string' ? JSON.parse(v) : v;
          var url = o && urlMarket(o.url);
          if(url && o.activo !== false) out = { url: url };
        }catch(e){}
        listo(out);
      }, function(){ listo(null); });
    }catch(e){ listo(null); }
  }

  function pintarGrupos(){
    var cont = document.getElementById('scGrupos'); if(!cont) return;
    if(ST.grupos === 'cargando'){ cont.innerHTML = filaMarket() + '<div class="sc-fb-vacio">Cargando grupos…</div>'; return; }
    var gs = Array.isArray(ST.grupos) ? ST.grupos : [];
    cont.innerHTML = filaMarket() + (gs.length ? gs.map(filaGrupo).join('')
      : '<div class="sc-fb-vacio">Todavía no hay grupos cargados. La administración de la Feria los va a sumar pronto. Mientras tanto podés compartir tus publicaciones donde quieras con 📲 Compartir.</div>');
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

  // Instructivo de la sección (texto de la administración), plegado para no tapar las publicaciones.
  var GUIA_HTML =
    '<details class="sc-guia">' +
      '<summary><span>❓ ¿Cómo funciona?</span><i class="sc-g-ver">Ver ▾</i><i class="sc-g-ocu">Ocultar ▴</i></summary>' +
      '<div class="sc-guia-c">' +
        '<h3>🚀 Tu sección comercial con IA</h3>' +
        '<p>Una nueva herramienta para promocionar tus productos y vender más.</p>' +
        '<h3>🛍 Publicaciones automáticas</h3>' +
        '<p>El sistema selecciona los 3 artículos más económicos que tenés publicados en la web y genera automáticamente una publicidad profesional con fotografía, descripción comercial, precio e identificación de tu local.</p>' +
        '<h3>📢 ¿Cómo publicar en grupos de Facebook?</h3>' +
        '<ol><li>Presioná «Copiar publicidad».</li><li>Elegí uno de los grupos de Facebook disponibles y presioná «Abrir grupo».</li><li>Pegá la imagen publicitaria y publicala.</li></ol>' +
        '<p>¡Así de sencillo! La imagen ya contiene la fotografía y toda la información comercial del producto.</p>' +
        '<p class="sc-g-rec">Recomendación: agregá un título breve relacionado con el artículo para favorecer su aparición en las búsquedas de Facebook.</p>' +
        '<h3>🛒 ¿Cómo publicar en Marketplace?</h3>' +
        '<ol><li>Presioná «Descargar imagen».</li><li>Presioná «Copiar texto».</li><li>Hacé clic en el acceso a Marketplace.</li><li>Cargá la imagen descargada, pegá el texto y completá los campos solicitados por Facebook.</li><li>Publicá tu artículo.</li></ol>' +
        '<h3>📸 ¿Cómo publicar en Instagram?</h3>' +
        '<p>Se hace desde el celular, con la app de Instagram instalada. Cada botón arma la imagen con el tamaño justo.</p>' +
        '<p><b>Historia</b></p>' +
        '<ol><li>Presioná «Historia».</li><li>En el menú que se abre, elegí Instagram y después «Historias».</li><li>Publicala. La imagen ya tiene la foto, el precio y tu local, no hace falta escribir nada.</li></ol>' +
        '<p><b>Feed</b></p>' +
        '<ol><li>Presioná «Feed». Se copia el texto de la publicación y se abre el menú para compartir.</li><li>Elegí Instagram y después «Feed» o «Publicación».</li><li>En el pie de foto, mantené apretado, tocá «Pegar» y publicala.</li></ol>' +
        '<p class="sc-g-rec">Instagram no deja que el texto se cargue solo, por eso hay que pegarlo. Desde la computadora no funciona: ahí la imagen se descarga.</p>' +
        '<h3>✨ Generá tus propias publicaciones</h3>' +
        '<!--CUPO1-->' +
        '<p>Presioná «Generar nuevas publicaciones», seleccioná el artículo que quieras promocionar entre los que ya tenés publicados en la web y la inteligencia artificial preparará toda la publicidad.</p>' +
        '<!--CUPO2-->' +
        '<h3>💡 ¡Aprovechá esta herramienta!</h3>' +
        '<p>La inteligencia artificial hace el trabajo comercial por vos. Promocioná tus productos fácilmente y llegá a más clientes.</p>' +
      '</div>' +
    '</details>';

  function guiaHtml(){
    if(sinLimite()) return GUIA_HTML
      .replace('<!--CUPO1-->', '<p>Además de las tres publicidades automáticas, podés generar todas las publicaciones adicionales que quieras.</p>')
      .replace('<!--CUPO2-->', '');
    return GUIA_HTML
      .replace('<!--CUPO1-->', '<p>Además de las tres publicidades automáticas, disponés de 2 publicaciones adicionales por semana.</p>')
      .replace('<!--CUPO2-->', '<p>Tu cupo se renueva cada semana.</p>');
  }
  function repintarGuia(){
    var g = document.querySelector('.sc-guia'); if(!g) return;
    var abierto = g.open, tmp = document.createElement('div'); tmp.innerHTML = guiaHtml();
    var n = tmp.firstChild; n.open = abierto; g.parentNode.replaceChild(n, g);
  }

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
        guiaHtml() +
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
    cargarMarket();
    ST.prods.forEach(precargarImg);
    pedir();
  };

  // Se llama desde mostrar(d), después de armar el contenido: deja el banner arriba de todo.
  window.scBoton = function(d){
    if(!ST.d || String(ST.d.local) !== String(d.local)){
      ST.pubs = {}; ST.archivos = {}; ST.fotoProm = {}; ST.imgs = {}; ST.ads = {}; ST.ig = {}; ST.logo = null; ST.aviso = '';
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
