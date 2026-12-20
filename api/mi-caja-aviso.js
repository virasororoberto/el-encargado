// Aviso de cierre de caja de Mi Caja: manda una notificación al dueño
// (solo si activó el aviso). Lo llama mi-caja.html después de cerrar la caja.
const webpush = require('web-push');

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const VAPID_PUBLIC = 'BOAGNXh39542q19k8wIvx_jETHpHlNT8eo96zKW9wqsIdIvkNanow0cpXsV3m4DNVbUS95nFP-ftSew7W_NJjG0';

async function rpc(fn, args) {
  const r = await fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  return r.status === 204 ? null : r.json();
}
const plata = n => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-AR');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  const priv = process.env.VAPID_PRIVATE;
  if (!priv) { res.status(500).json({ ok: false, error: 'Falta VAPID_PRIVATE' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const token = body && typeof body.token === 'string' ? body.token : '';
  if (!/^[a-f0-9]{64}$/.test(token)) { res.status(400).json({ ok: false }); return; }

  let d;
  try { d = await rpc('mc_aviso_cierre', { p_token: token }); } catch (e) { res.status(500).json({ ok: false }); return; }
  if (!d || !d.ok || !d.enviar) { res.status(200).json({ ok: true, enviados: 0 }); return; }

  const c = d.resumen || {};
  const dif = Math.abs(Number(c.diferencia) || 0) < 1 ? 'da justo' : 'diferencia ' + plata(c.diferencia);
  const payload = JSON.stringify({
    title: 'Caja cerrada',
    body: `${plata(c.ventas_total)} en ${c.ventas_cantidad} ventas · ${dif} · cerró ${c.cerrada_por || ''}`,
    url: 'mi-caja.html',
    tag: 'micaja-cierre'
  });
  webpush.setVapidDetails('mailto:virasororoberto@gmail.com', VAPID_PUBLIC, priv);
  let ok = 0;
  for (const s of d.subs || []) {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload); ok++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { try { await rpc('mc_push_baja', { p_endpoint: s.endpoint }); } catch (_) {} } }
  }
  res.status(200).json({ ok: true, enviados: ok });
};
