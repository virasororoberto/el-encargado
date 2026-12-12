// Página de tienda con su tarjeta para WhatsApp y Google: sirve tienda.html
// con el nombre, la descripción y la foto de la tienda en las etiquetas og.
// Los datos de la tienda los sigue cargando la página como siempre.

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
const SITE = 'https://www.feriadellitoral.com.ar';

function fotoUrl(foto){ const f = String(foto || '').split(',')[0].trim(); if (!f) return ''; if (f.startsWith('http')) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w1200'; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }
function slugify(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }
async function get(path){ const r = await fetch(SUPA_URL + '/rest/v1/' + path, { headers: H }); const a = await r.json(); return Array.isArray(a) ? a : []; }

module.exports = async (req, res) => {
  const q = req.query || {};
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let html = '';
  try { const r = await fetch('https://' + host + '/tienda.html', { headers: { 'x-tienda-og': '1' } }); if (r.ok) html = await r.text(); } catch(e) {}
  if (!html) {
    const dest = q.local ? ('/tienda.html?local=' + encodeURIComponent(q.local)) : ('/tienda.html?slug=' + encodeURIComponent(q.slug || ''));
    res.setHeader('Location', dest); return res.status(302).end();
  }

  let local = parseInt(q.local) || 0, t = null, nombre = '', rubro = '';
  try {
    const slug = String(q.slug || '');
    if (!local && slug && slug.indexOf('.') < 0) {
      const s = slugify(slug);
      const ts = await get('tiendas?autorizado=eq.true&select=local,titulo');
      const hit = ts.find(x => x.titulo && slugify(x.titulo) === s);
      if (hit) local = parseInt(hit.local) || 0;
      if (!local) { const ls = await get('locales?select=local,nombre'); const h2 = ls.find(x => { const n = String(x.nombre || '').replace(/^\d+\s*-\s*/, ''); return n && slugify(n) === s; }); if (h2) local = parseInt(h2.local) || 0; }
    }
    if (local) {
      const [ta, la, ra] = await Promise.all([
        get('tiendas?local=eq.' + local + '&autorizado=eq.true&select=titulo,descripcion,logo,portada&limit=1'),
        get('locales?local=eq.' + local + '&select=nombre&limit=1'),
        get('rubros?local=eq.' + local + '&select=rubro&limit=1')
      ]);
      t = ta[0] || null;
      nombre = (t && t.titulo) || String((la[0] && la[0].nombre) || '').replace(/^\d+\s*-\s*/, '').trim();
      rubro = String((ra[0] && ra[0].rubro) || '').split(',').map(x => x.trim()).filter(Boolean).join(' · ');
    }
  } catch(e) {}

  if (t && nombre) {
    const url = SITE + '/l/' + local;
    const title = nombre + ' — Feria del Litoral';
    const desc = (String(t.descripcion || '').trim() || ((rubro ? rubro + '. ' : '') + 'Mirá los productos de ' + nombre + ' y consultá por WhatsApp.')).slice(0, 200) + ' · Feria del Litoral, Santa Fe';
    const img = fotoUrl(t.portada) || fotoUrl(t.logo) || (SITE + '/navidad-banner-v2.jpg');
    const tags =
      '<title>' + esc(title) + '</title>' +
      '<meta name="description" content="' + esc(desc) + '">' +
      '<link rel="canonical" href="' + esc(url) + '">' +
      '<meta property="og:type" content="website">' +
      '<meta property="og:site_name" content="Feria del Litoral">' +
      '<meta property="og:title" content="' + esc(title) + '">' +
      '<meta property="og:description" content="' + esc(desc) + '">' +
      '<meta property="og:image" content="' + esc(img) + '">' +
      '<meta property="og:url" content="' + esc(url) + '">' +
      '<meta name="twitter:card" content="summary_large_image">';
    html = html.replace(/<title>[^<]*<\/title>/, tags);
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=120, stale-while-revalidate=600');
  res.status(200).send(html);
};
