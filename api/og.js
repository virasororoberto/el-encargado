// Tarjeta Open Graph para WhatsApp: cuando el cliente consulta por un producto,
// el link /p/:local/:prod muestra foto + nombre + precio. Los humanos son
// redirigidos a la tienda; los crawlers (WhatsApp) leen las etiquetas og.

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };

function fotoUrl(foto){ const f = String(foto || '').split(',')[0].trim(); if (!f) return ''; if (f.startsWith('http')) return f; return 'https://lh3.googleusercontent.com/d/' + f + '=w600'; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }
function pesos(n){ try { return '$' + Number(n).toLocaleString('es-AR'); } catch(e){ return '$' + n; } }

module.exports = async (req, res) => {
  const q = req.query || {};
  const local = parseInt(q.l);
  const pid = (q.p != null ? String(q.p) : '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const realUrl = 'https://' + host + '/l/' + (local || '') + '/' + encodeURIComponent(pid);

  let prod = null, tienda = '';
  try {
    if (local && pid) {
      const r = await fetch(SUPA_URL + '/rest/v1/productos?local=eq.' + local + '&id=eq.' + encodeURIComponent(pid) + '&select=titulo,precio,foto&limit=1', { headers: H });
      const a = await r.json(); prod = (Array.isArray(a) && a[0]) ? a[0] : null;
      const rt = await fetch(SUPA_URL + '/rest/v1/tiendas?local=eq.' + local + '&select=titulo&limit=1', { headers: H });
      const ta = await rt.json(); tienda = (Array.isArray(ta) && ta[0] && ta[0].titulo) || '';
    }
  } catch(e) {}

  const titulo = prod ? (prod.titulo || 'Producto') : 'Producto';
  const precio = (prod && Number(prod.precio) > 0) ? pesos(prod.precio) : '';
  const img = prod ? fotoUrl(prod.foto) : '';
  const ogTitle = esc(titulo + (tienda ? (' | ' + tienda) : ''));
  const ogDesc = esc((precio ? (precio + ' · ') : '') + 'Feria del Litoral');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(
'<!doctype html><html lang="es"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width, initial-scale=1">' +
'<meta property="og:type" content="product">' +
'<meta property="og:site_name" content="Feria del Litoral">' +
'<meta property="og:title" content="' + ogTitle + '">' +
'<meta property="og:description" content="' + ogDesc + '">' +
(img ? ('<meta property="og:image" content="' + esc(img) + '">') : '') +
'<meta property="og:url" content="' + esc(realUrl) + '">' +
'<meta name="twitter:card" content="summary_large_image">' +
'<title>' + ogTitle + '</title>' +
'<meta http-equiv="refresh" content="0;url=' + esc(realUrl) + '">' +
'<script>location.replace(' + JSON.stringify(realUrl) + ')</script>' +
'</head><body style="font-family:system-ui,sans-serif;padding:24px;color:#334155">Abriendo la tienda…</body></html>'
  );
};
