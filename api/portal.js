// Portada de la Feria (/), servida con feria.html. Agrega un bloque con los locales y
// los productos reales para buscadores y para quien no corre JavaScript. La página en
// pantalla se arma igual que siempre. Si algo falla, sale feria.html tal cual.

const S = require('./_seo');

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let html = await S.pagina(host, 'feria.html');
  if (!html) { res.setHeader('Location', '/feria.html'); return res.status(302).end(); }

  try {
    const [ts, ls, ps] = await Promise.all([
      S.get('tiendas?autorizado=eq.true&select=local,titulo'),
      S.get('locales?select=local,nombre'),
      S.getTodo('productos?select=id,local,titulo,precio,estado,stock,fecha&order=fecha.desc.nullslast')
    ]);
    const nomLoc = {}; ls.forEach(l => { nomLoc[S.numLocal(l.local)] = S.nombreLocal(null, l); });
    const tiendas = {}; ts.forEach(t => { const n = S.numLocal(t.local); if (n) tiendas[n] = S.nombreLocal(t, { nombre: nomLoc[n] }) || ('Local ' + n); });
    const prods = ps.filter(p => tiendas[S.numLocal(p.local)] && S.productoVisible(p));
    const nums = Object.keys(tiendas).map(Number).sort((a, b) => a - b);
    if (nums.length) {
      const lista = prods.slice(0, 200);
      const bloque =
        '<h1>Feria del Litoral — Comprá online</h1>' +
        '<p>El paseo de compras de Santa Fe: ' + prods.length + ' productos de ' + nums.length + ' locales. Av. Aristóbulo del Valle 8505, Santa Fe. Consultá por WhatsApp a cada local.</p>' +
        '<h2>Locales</h2><ul>' + nums.map(n => '<li><a href="/l/' + n + '">' + S.esc(tiendas[n]) + '</a></li>').join('') + '</ul>' +
        (lista.length ? '<h2>Productos</h2><ul>' + lista.map(p => { const n = S.numLocal(p.local); return '<li><a href="' + S.esc(S.urlProducto(n, p.id)) + '">' + S.esc(p.titulo) + '</a> ' + S.esc(S.pesos(p.precio)) + ' · ' + S.esc(tiendas[n]) + '</li>'; }).join('') + '</ul>' : '');
      html = S.insertarEnBody(html, S.noscript(bloque));
      html = S.insertarEnHead(html, S.ldJson({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Locales de Feria del Litoral',
        itemListElement: nums.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: S.SITE + '/l/' + n, name: tiendas[n] })) }), false);
    }
  } catch (e) {}

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
};
