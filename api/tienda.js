// Página de tienda (/l/81) y de producto (/l/81/abc123), servida con tienda.html.
// Para WhatsApp y Google agrega: título y descripción propios, foto, datos de
// producto (schema.org) y un bloque con el contenido real para quien no corre JavaScript.
// Los datos en pantalla los sigue cargando la página como siempre.

const S = require('./_seo');

module.exports = async (req, res) => {
  const q = req.query || {};
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let html = await S.pagina(host, 'tienda.html');
  if (!html) {
    let dest = q.local ? ('/tienda.html?local=' + encodeURIComponent(q.local)) : ('/tienda.html?slug=' + encodeURIComponent(q.slug || ''));
    if (q.prod) dest += '&prod=' + encodeURIComponent(q.prod);
    res.setHeader('Location', dest); return res.status(302).end();
  }

  let local = S.numLocal(q.local), t = null, nombre = '', rubro = '', prods = [], prod = null, prodPedido = String(q.prod || '');
  try {
    const slug = String(q.slug || '');
    if (!local && slug && slug.indexOf('.') < 0) {
      const s = S.slugify(slug);
      const ts = await S.get('tiendas?autorizado=eq.true&select=local,titulo');
      const hit = ts.find(x => x.titulo && S.slugify(x.titulo) === s);
      if (hit) local = S.numLocal(hit.local);
      if (!local) { const ls = await S.get('locales?select=local,nombre'); const h2 = ls.find(x => { const n = S.nombreLocal(null, x); return n && S.slugify(n) === s; }); if (h2) local = S.numLocal(h2.local); }
    }
    if (local) {
      const pedidos = [
        S.get('tiendas?local=eq.' + local + '&autorizado=eq.true&select=titulo,descripcion,logo,portada&limit=1'),
        S.get('locales?local=eq.' + local + '&select=nombre&limit=1'),
        S.get('rubros?local=eq.' + local + '&select=rubro&limit=1'),
        S.get('productos?local=eq.' + local + '&select=id,titulo,precio,precio_antes,foto,stock,estado,descripcion,talles,fecha&order=fecha.desc.nullslast&limit=400')
      ];
      const [ta, la, ra, pa] = await Promise.all(pedidos);
      t = ta[0] || null;
      nombre = S.nombreLocal(t, la[0]);
      rubro = String((ra[0] && ra[0].rubro) || '').split(',').map(x => x.trim()).filter(Boolean).join(' · ');
      prods = pa.filter(S.productoVisible);
      if (prodPedido) prod = prods.find(p => String(p.id) === prodPedido) || null;
    }
  } catch (e) {}

  if (t && nombre) {
    const urlTienda = S.SITE + '/l/' + local;
    const imgTienda = S.fotoUrl(t.portada, 1200) || S.fotoUrl(t.logo, 1200) || (S.SITE + '/navidad-banner-v2.jpg');
    const tienda = { '@type': 'Store', name: nombre, url: urlTienda, image: imgTienda, address: S.DIRECCION,
      containedInPlace: { '@type': 'ShoppingCenter', name: 'Feria del Litoral', url: S.SITE + '/' } };

    if (prod) {
      // ── Página de un producto ──
      const url = S.urlProducto(local, prod.id);
      const precio = Number(prod.precio), antes = Number(prod.precio_antes) || 0;
      const title = prod.titulo + ' ' + S.pesos(precio) + ' — ' + nombre + ' | Feria del Litoral';
      const desc = S.corto((prod.descripcion ? prod.descripcion + '. ' : '') + S.pesos(precio) + ' en ' + nombre + ', Feria del Litoral, Santa Fe. Consultá por WhatsApp.', 200);
      const imgs = S.fotos(prod.foto, 1200);
      const ld = { '@context': 'https://schema.org', '@type': 'Product', name: prod.titulo, sku: String(prod.id), url: url,
        description: S.corto(prod.descripcion || (prod.titulo + ' en ' + nombre + ', Feria del Litoral, Santa Fe.'), 500),
        offers: { '@type': 'Offer', url: url, price: String(precio), priceCurrency: 'ARS', availability: S.disponibilidad(prod.stock), itemCondition: 'https://schema.org/NewCondition', seller: tienda } };
      if (imgs.length) ld.image = imgs;
      const tags =
        '<title>' + S.esc(title) + '</title>' +
        '<meta name="description" content="' + S.esc(desc) + '">' +
        '<link rel="canonical" href="' + S.esc(url) + '">' +
        '<meta property="og:type" content="product">' +
        '<meta property="og:site_name" content="Feria del Litoral">' +
        '<meta property="og:title" content="' + S.esc(prod.titulo + ' | ' + nombre) + '">' +
        '<meta property="og:description" content="' + S.esc(desc) + '">' +
        '<meta property="og:image" content="' + S.esc(imgs[0] || imgTienda) + '">' +
        '<meta property="og:url" content="' + S.esc(url) + '">' +
        '<meta property="product:price:amount" content="' + S.esc(String(precio)) + '">' +
        '<meta property="product:price:currency" content="ARS">' +
        '<meta name="twitter:card" content="summary_large_image">' +
        S.ldJson(ld) +
        S.ldJson({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Feria del Litoral', item: S.SITE + '/' },
          { '@type': 'ListItem', position: 2, name: nombre, item: urlTienda },
          { '@type': 'ListItem', position: 3, name: prod.titulo, item: url } ] });
      html = S.insertarEnHead(html, tags, true);
      const otros = prods.filter(p => p !== prod).slice(0, 12);
      html = S.insertarEnBody(html, S.noscript(
        '<p><a href="/">Feria del Litoral</a> › <a href="' + S.esc(urlTienda) + '">' + S.esc(nombre) + '</a></p>' +
        '<h1>' + S.esc(prod.titulo) + '</h1>' +
        (imgs[0] ? '<img src="' + S.esc(S.fotoUrl(prod.foto, 600)) + '" alt="' + S.esc(prod.titulo) + '" width="300">' : '') +
        '<p><strong>' + S.esc(S.pesos(precio)) + '</strong>' + (antes > precio ? ' <s>' + S.esc(S.pesos(antes)) + '</s>' : '') + '</p>' +
        (prod.talles ? '<p>Talles: ' + S.esc(prod.talles) + '</p>' : '') +
        (prod.descripcion ? '<p>' + S.esc(prod.descripcion) + '</p>' : '') +
        '<p>Lo vende <a href="' + S.esc(urlTienda) + '">' + S.esc(nombre) + '</a>, local ' + local + ' de Feria del Litoral, Av. Aristóbulo del Valle 8505, Santa Fe.</p>' +
        (otros.length ? '<h2>Más de ' + S.esc(nombre) + '</h2><ul>' + otros.map(p => '<li><a href="' + S.esc(S.urlProducto(local, p.id)) + '">' + S.esc(p.titulo) + '</a> ' + S.esc(S.pesos(p.precio)) + '</li>').join('') + '</ul>' : '')));
    } else {
      // ── Página de la tienda (o producto que ya no está: se muestra la tienda sin indexar) ──
      const title = nombre + ' — Feria del Litoral';
      const desc = (String(t.descripcion || '').trim() || ((rubro ? rubro + '. ' : '') + 'Mirá los productos de ' + nombre + ' y consultá por WhatsApp.')).slice(0, 200) + ' · Feria del Litoral, Santa Fe';
      const ldTienda = Object.assign({ '@context': 'https://schema.org' }, tienda, { description: S.corto(t.descripcion || desc, 300) });
      const tags =
        '<title>' + S.esc(title) + '</title>' +
        '<meta name="description" content="' + S.esc(desc) + '">' +
        '<link rel="canonical" href="' + S.esc(urlTienda) + '">' +
        '<meta property="og:type" content="website">' +
        '<meta property="og:site_name" content="Feria del Litoral">' +
        '<meta property="og:title" content="' + S.esc(title) + '">' +
        '<meta property="og:description" content="' + S.esc(desc) + '">' +
        '<meta property="og:image" content="' + S.esc(imgTienda) + '">' +
        '<meta property="og:url" content="' + S.esc(urlTienda) + '">' +
        '<meta name="twitter:card" content="summary_large_image">' +
        (prodPedido ? '<meta name="robots" content="noindex,follow">' : '') +
        S.ldJson(ldTienda) +
        (prods.length ? S.ldJson({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Productos de ' + nombre,
          itemListElement: prods.slice(0, 100).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: S.urlProducto(local, p.id), name: p.titulo })) }) : '');
      html = S.insertarEnHead(html, tags, true);
      html = S.insertarEnBody(html, S.noscript(
        '<p><a href="/">Feria del Litoral</a></p>' +
        '<h1>' + S.esc(nombre) + '</h1>' +
        (rubro ? '<p>' + S.esc(rubro) + '</p>' : '') +
        (t.descripcion ? '<p>' + S.esc(t.descripcion) + '</p>' : '') +
        '<p>Local ' + local + ' de Feria del Litoral, Av. Aristóbulo del Valle 8505, Santa Fe.</p>' +
        (prods.length ? '<h2>Productos</h2><ul>' + prods.map(p => '<li><a href="' + S.esc(S.urlProducto(local, p.id)) + '">' + S.esc(p.titulo) + '</a> ' + S.esc(S.pesos(p.precio)) + (String(p.stock).toUpperCase() === 'AGOTADO' ? ' (agotado)' : '') + '</li>').join('') + '</ul>' : '')));
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
};
