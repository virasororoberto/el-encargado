// Mapa del sitio para Google: la portada y la página de cada tienda habilitada.
const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const SITE = 'https://www.feriadellitoral.com.ar';

module.exports = async (req, res) => {
  let locales = [];
  try {
    const r = await fetch(SUPA_URL + '/rest/v1/tiendas?autorizado=eq.true&select=local', { headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY } });
    const a = await r.json(); if (Array.isArray(a)) locales = a.map(x => parseInt(x.local)).filter(Boolean).sort((x, y) => x - y);
  } catch(e) {}
  const urls = [SITE + '/'].concat(locales.map(n => SITE + '/l/' + n));
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url><loc>' + u + '</loc><changefreq>daily</changefreq></url>').join('\n') + '\n</urlset>\n');
};
