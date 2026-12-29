// Recordatorio de acuerdos con los locales. Lo llama Vercel una vez por día (ver "crons" en vercel.json).
// Busca los acuerdos pendientes que vencen en los próximos días y:
//  - le recuerda al propietario lo acordado, por Mi Local, un día antes y el mismo día (solo si está prendido en Ajustes y para ese acuerdo). Nunca le llega lo anotado de la charla.
//  - avisa dos días antes a los equipos de la administración que activaron los avisos, con lo que se habló.
// Sin CRON_SECRET (o sin la misma clave en privado.tokens) no hace nada.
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
  if (!r.ok) throw new Error(fn + ' ' + r.status);
  return r.json();
}
const plata = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-AR');
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fecha = iso => { const p = String(iso).split('-').map(Number); return DIAS[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + ' ' + p[2] + '/' + p[1]; };
const nombre = a => String(a.titular || '').replace(/^\d+\s*-\s*/, '').trim() || ('Local ' + a.local);

function armar(a) {
  const cuando = a.dias <= 0 ? 'Hoy' : a.dias === 1 ? 'Mañana' : 'En ' + a.dias + ' días';
  const pagado = Number(a.pago && a.pago.pagado) || 0;
  let que;
  if (a.tipo === 'pago') {
    que = 'Quedó en pagar' + (a.monto ? ' ' + plata(a.monto) : '') + ' el ' + fecha(a.fecha) + '.';
    if (a.monto && pagado >= Number(a.monto)) que += ' Ya figura cargado: revisalo y marcalo cumplido.';
    else if (pagado > 0) que += ' Figuran cargados ' + plata(pagado) + ' desde la charla.';
    else que += ' Todavía no figura ningún pago.';
  } else que = 'Quedaron para el ' + fecha(a.fecha) + '.';
  const h = String(a.hablado || '').replace(/\s+/g, ' ').trim();
  return {
    title: cuando + ': ' + nombre(a) + ' (local ' + a.local + ')',
    body: que + ' Lo hablado: ' + (h.length > 160 ? h.slice(0, 157) + '...' : h),
    url: 'admin.html', tag: 'acuerdo-' + a.id
  };
}

module.exports = async (req, res) => {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.authorization !== 'Bearer ' + secreto) { res.status(401).json({ ok: false }); return; }
  const priv = process.env.VAPID_PRIVATE;
  if (!priv) { res.status(500).json({ ok: false, error: 'Falta VAPID_PRIVATE' }); return; }
  webpush.setVapidDetails('mailto:virasororoberto@gmail.com', VAPID_PUBLIC, priv);

  let d;
  try { d = await rpc('ac_recordatorios', { p_secreto: secreto }); } catch (e) { res.status(500).json({ ok: false, error: 'No se pudo leer' }); return; }
  if (!d || !d.ok) { res.status(500).json({ ok: false, error: 'La clave no coincide' }); return; }

  const muertos = new Set(); let equipo = 0, propietarios = 0;
  const mandar = async (lista, payload) => {
    let ok = 0; const bajas = [];
    for (const x of lista) {
      if (muertos.has(x.id)) continue;
      try { await webpush.sendNotification({ endpoint: x.endpoint, keys: x.keys }, payload); ok++; }
      catch (err) { if (err.statusCode === 404 || err.statusCode === 410) { muertos.add(x.id); bajas.push(String(x.id)); } }
    }
    return { ok, bajas };
  };
  const paso = async (a, destino, lista, datos) => {
    const base = { p_secreto: secreto, p_acuerdo: a.id, p_fecha: a.fecha, p_destino: destino };
    try {
      if (await rpc('ac_recordatorio_tomar', base) !== true) return 0;
      const r = await mandar(lista, JSON.stringify(datos));
      await rpc('ac_recordatorio_fin', Object.assign({ p_equipos: r.ok, p_bajas: r.bajas }, base));
      return r.ok ? 1 : 0;
    } catch (e) { return 0; }
  };
  const admin = d.equipos.map(e => ({ id: e.id, endpoint: e.push.endpoint, keys: e.push.keys }));
  for (const a of d.acuerdos) {
    if (a.al_propietario && a.mensaje) propietarios += await paso(a, a.al_propietario, a.celulares, { title: 'Feria del Litoral', body: a.mensaje, url: 'mi-local.html', tag: 'acuerdo-' + a.id });
    if (a.al_equipo && admin.length) equipo += await paso(a, 'equipo', admin, armar(a));
  }
  res.status(200).json({ ok: true, acuerdos: d.acuerdos.length, propietarios, equipo });
};
module.exports.armar = armar;
