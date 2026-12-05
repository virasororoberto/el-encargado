// Despachador de avisos de rubro con retraso.
// Busca auditorías marcadas "no coincide" cuyo tiempo de espera ya pasó
// y recién ahí le manda el aviso al local (push + campanita). Idempotente.

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
const HJ = Object.assign({ 'Content-Type': 'application/json' }, H);

function mensajeRubro(rubroDef){
  return 'Hola 👋 Desde la Administración de la Feria del Litoral: en una recorrida de control notamos que el rubro de tu local podría no coincidir con el que tenemos registrado' +
    (rubroDef ? (' (tenemos registrado: «' + rubroDef + '»)') : '') + '. ' +
    'Te pedimos que te acerques a administración cuando puedas para revisarlo y mantener todo en orden. ¡Gracias por tu colaboración! 💙';
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }

  const ahora = new Date().toISOString();
  try {
    const r = await fetch(SUPA_URL + '/rest/v1/seg_aud?notif_estado=eq.pendiente&notif_cuando=lte.' + encodeURIComponent(ahora) + '&select=id,local,rubro_definido', { headers: H });
    let pend = await r.json();
    if (!Array.isArray(pend)) pend = [];
    const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
    let enviados = 0;
    for (const x of pend) {
      // marcar primero como enviado (evita duplicados si corre dos veces)
      await fetch(SUPA_URL + '/rest/v1/seg_aud?id=eq.' + encodeURIComponent(x.id), {
        method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, HJ), body: JSON.stringify({ notif_estado: 'enviado' })
      });
      try {
        await fetch(base + '/api/enviar-push', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locales: [x.local], titulo: 'Feria del Litoral · Rubros', body: mensajeRubro(x.rubro_definido), url: 'mi-local.html' }) });
        enviados++;
      } catch(e){}
    }
    res.status(200).json({ ok: true, enviados: enviados, pendientes: pend.length });
  } catch(e) {
    res.status(500).json({ ok: false, error: e.message });
  }
};
