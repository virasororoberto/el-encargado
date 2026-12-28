// Ayudas compartidas para que Google y otros buscadores lean la Feria sin JavaScript.
// Los archivos de api/ que empiezan con _ no son páginas: solo los usan las otras funciones.

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
const SITE = 'https://www.feriadellitoral.com.ar';
const DIRECCION = { '@type': 'PostalAddress', streetAddress: 'Av. Aristóbulo del Valle 8505', addressLocality: 'Santa Fe', addressRegion: 'Santa Fe', addressCountry: 'AR' };

function conTiempo(ms) { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return { signal: c.signal, fin: () => clearTimeout(t) }; }

// Lee una tabla de Supabase; si tarda o falla devuelve [] para que la página igual salga.
async function get(path, ms) {
  const k = conTiempo(ms || 4000);
  try { const r = await fetch(SUPA_URL + '/rest/v1/' + path, { headers: H, signal: k.signal }); const a = await r.json(); return Array.isArray(a) ? a : []; }
  catch (e) { return []; } finally { k.fin(); }
}

// Trae todas las filas de a 1000 (Supabase corta en 1000 por pedido).
async function getTodo(path, ms) {
  let out = [];
  for (let desde = 0; desde < 20000; desde += 1000) {
    const k = conTiempo(ms || 5000);
    try {
      const r = await fetch(SUPA_URL + '/rest/v1/' + path, { headers: Object.assign({ Range: desde + '-' + (desde + 999), 'Range-Unit': 'items' }, H), signal: k.signal });
      const a = await r.json(); if (!Array.isArray(a)) break;
      out = out.concat(a); if (a.length < 1000) break;
    } catch (e) { break; } finally { k.fin(); }
  }
  return out;
}

// Trae una página propia del sitio (feria.html, tienda.html).
async function pagina(host, archivo) {
  const k = conTiempo(5000);
  try { const r = await fetch('https://' + host + '/' + archivo, { headers: { 'x-seo-prerender': '1' }, signal: k.signal }); return r.ok ? await r.text() : ''; }
  catch (e) { return ''; } finally { k.fin(); }
}

function fotoUrl(foto, w) { const f = String(foto || '').split(',')[0].trim(); if (!f) return ''; if (f.startsWith('http')) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w' + (w || 800); }
function fotos(foto, w) { return String(foto || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 5).map(f => f.startsWith('http') ? f : ('https://lh3.googleusercontent.com/d/' + f + '=w' + (w || 800))); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function pesos(n) { try { return '$' + Number(n).toLocaleString('es-AR', { maximumFractionDigits: 0 }); } catch (e) { return '$' + n; } }
function slugify(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }
function numLocal(x) { return parseInt(String(x == null ? '' : x).replace(/\.0$/, '')) || 0; }
function nombreLocal(t, l) { return String((t && t.titulo) || (l && l.nombre) || '').replace(/^\d+\s*-\s*/, '').trim(); }
function corto(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }

// Mismo criterio que el portal y la tienda: activo y con precio mayor a 0.
function productoVisible(p) { const e = String(p.estado || 'ACTIVO').toUpperCase(); return e !== 'ELIMINADO' && e !== 'PAUSADO' && Number(p.precio) > 0; }
function urlProducto(local, id) { return SITE + '/l/' + numLocal(local) + '/' + encodeURIComponent(String(id)); }
function disponibilidad(stock) { return String(stock || '').toUpperCase() === 'AGOTADO' ? 'https://schema.org/OutOfStock' : (String(stock || '').toUpperCase() === 'ULTIMAS' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock'); }

// Banner de la temporada (mismas fechas que temporada.js): es la imagen que se ve al compartir el link.
function bannerTemporada() { const h = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); return SITE + (h < '2027-01-01' ? '/banner-fin-de-anio.jpg' : (h < '2027-01-06' ? '/banner-anio-nuevo.jpg' : '/banner-verano.jpg')); }

// JSON seguro dentro de <script>: que nada del texto pueda cerrar la etiqueta.
function ldJson(obj) { return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>'; }

// Bloque que leen los buscadores y quien no tenga JavaScript; el resto ve la página de siempre.
function noscript(html) { return '<noscript><div style="max-width:960px;margin:0 auto;padding:16px;font-family:system-ui,sans-serif;color:#1C1420">' + html + '</div></noscript>'; }

function insertarEnHead(html, tags, reemplazarTitulo) {
  if (reemplazarTitulo && /<title>[^<]*<\/title>/.test(html)) return html.replace(/<title>[^<]*<\/title>/, tags);
  return html.replace('</head>', tags + '</head>');
}
function insertarEnBody(html, bloque) { return html.replace(/<body([^>]*)>/, m => m + bloque); }

module.exports = { SITE, bannerTemporada, DIRECCION, get, getTodo, pagina, fotoUrl, fotos, esc, pesos, slugify, numLocal, nombreLocal, corto, productoVisible, urlProducto, disponibilidad, ldJson, noscript, insertarEnHead, insertarEnBody };
