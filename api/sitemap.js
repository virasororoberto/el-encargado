// Mapa del sitio para Google: la portada, cada tienda habilitada y cada producto
// activo con precio mayor a 0 (los ocultos, pausados o en $0 quedan afuera).

const S = require('./_seo');

function fecha(f) { if (!f) return ''; const d = new Date(f); return isNaN(d) ? '' : d.toISOString().slice(0, 10); }

module.exports = async (req, res) => {
  const [ts, ps] = await Promise.all([
    S.get('tiendas?autorizado=eq.true&select=local'),
    S.getTodo('productos?select=id,local,precio,estado,fecha&order=local.asc')
  ]);
  if (!ts.length) { res.setHeader('Retry-After', '600'); res.setHeader('Cache-Control', 'no-store'); return res.status(503).send('Mapa del sitio no disponible por un momento'); }
  const habil = {}; ts.forEach(t => { const n = S.numLocal(t.local); if (n) habil[n] = 1; });
  const locales = Object.keys(habil).map(Number).sort((a, b) => a - b);
  const ultima = {};
  const urls = [];
  ps.filter(p => habil[S.numLocal(p.local)] && S.productoVisible(p)).forEach(p => {
    const n = S.numLocal(p.local), f = fecha(p.fecha);
    if (f && (!ultima[n] || f > ultima[n])) ultima[n] = f;
    urls.push({ loc: S.urlProducto(n, p.id), lastmod: f, freq: 'weekly' });
  });
  const todas = [{ loc: S.SITE + '/', freq: 'daily' }]
    .concat(locales.map(n => ({ loc: S.SITE + '/l/' + n, lastmod: ultima[n] || '', freq: 'daily' })))
    .concat(urls);
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    todas.map(u => '  <url><loc>' + S.esc(u.loc) + '</loc>' + (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') + '<changefreq>' + u.freq + '</changefreq></url>').join('\n') + '\n</urlset>\n');
};
