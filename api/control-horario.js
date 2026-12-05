// Motor de escalada de horarios: avisos amables (1-3), duro (4), multa (5+),
// con ventana de 2 meses que reinicia el contador. Aplica la multa a varios.multas
// y dispara el aviso al local (push + campanita) vía /api/enviar-push.

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const VENTANA_DIAS = 62; // ~2 meses

const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
const HJ = Object.assign({ 'Content-Type': 'application/json' }, H);

function hoyCordoba(){ try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' }); } catch(e){ return new Date().toISOString().slice(0,10); } }
function diffDias(a, b){ try { return Math.round((new Date(a+'T00:00:00Z') - new Date(b+'T00:00:00Z'))/86400000); } catch(e){ return 999; } }
function pesos(n){ try { return '$' + Number(n).toLocaleString('es-AR'); } catch(e){ return '$'+n; } }

const FRASE = {
  tarde:   'abriste más tarde del horario de apertura',
  cerrado: 'no registramos la apertura de tu local',
  temprano:'cerraste antes del horario de cierre',
  abierto: 'tu local quedó abierto pasado el horario de cierre'
};

function armarMensaje(nivel, estado, monto, motivo){
  const frase = FRASE[estado] || 'hubo una novedad con tus horarios';
  const nota = motivo ? (' (Tomamos nota del motivo que nos pasaste: «' + motivo + '».)') : '';
  if (nivel === 'amable') {
    return 'Hola 👋 Desde la Administración de la Feria del Litoral queremos comentarte, con el mayor respeto, que hoy ' + frase + '. ' +
      'No es un reclamo: entre todos construimos una Feria que se ve siempre viva. Cuando cada local respeta el mismo horario, los clientes saben que —vengan a la hora que vengan— van a encontrar todo funcionando, y eso nos beneficia a cada uno. ' +
      'Te pedimos por favor que nos acompañes con los horarios. ¡Gracias por ser parte! 💙' + nota;
  }
  if (nivel === 'duro') {
    return 'Hola. Desde la Administración necesitamos ser claros: ya van varias veces que registramos que ' + frase + ', y te lo pedimos en cada ocasión de buena manera. ' +
      'Te solicitamos formalmente que respetes los horarios de apertura y cierre de la Feria. ' +
      'Te avisamos que, de volver a ocurrir, se aplicará una multa conforme al reglamento. Confiamos en que lo vamos a resolver entre todos.' + nota;
  }
  // multa
  return 'Hola. Lamentablemente, pese a los avisos anteriores, hoy ' + frase + '. ' +
    'Conforme al reglamento de la Feria, se aplicó una multa de ' + pesos(monto) + ' por incumplimiento de horarios, que se suma a tu cuenta. ' +
    'Te pedimos regularizar los horarios para evitar nuevas sanciones. Quedamos a disposición por cualquier inconveniente.' + nota;
}

async function jget(url){ const r = await fetch(url, { headers: H }); const t = await r.text(); try { return JSON.parse(t); } catch(e){ return []; } }

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok:false, error:'Method not allowed' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch(e){ body = {}; } }
  body = body || {};
  const local = parseInt(body.local);
  const tipo = String(body.tipo || '');
  const estado = String(body.estado || '');
  const motivo = (body.motivo ? String(body.motivo).trim() : '') || '';
  if (!local || !estado) { res.status(400).json({ ok:false, error:'Faltan datos (local/estado)' }); return; }

  const hoy = hoyCordoba();
  try {
    // 1) Dedup: ¿ya hay una infracción de este local hoy? (1 strike por día)
    const yaHoy = await jget(SUPA_URL + '/rest/v1/seg_infracciones?local=eq.' + local + '&fecha=eq.' + hoy + '&select=id&limit=1');
    if (Array.isArray(yaHoy) && yaHoy.length) { res.status(200).json({ ok:true, skip:true, motivo:'ya contabilizado hoy' }); return; }

    // 2) Última infracción previa para calcular el contador
    const prev = await jget(SUPA_URL + '/rest/v1/seg_infracciones?local=eq.' + local + '&order=fecha.desc,hora.desc&select=contador,fecha&limit=1');
    let contador = 1;
    if (Array.isArray(prev) && prev.length) {
      const gap = diffDias(hoy, prev[0].fecha);
      contador = (gap <= VENTANA_DIAS) ? (Number(prev[0].contador || 0) + 1) : 1; // >2 meses => reinicia
    }
    const nivel = contador <= 3 ? 'amable' : (contador === 4 ? 'duro' : 'multa');

    // 3) Monto de multa (config)
    let monto = 0;
    if (nivel === 'multa') {
      const cfg = await jget(SUPA_URL + '/rest/v1/seg_config?clave=eq.multa_monto&select=valor&limit=1');
      monto = (Array.isArray(cfg) && cfg.length) ? (parseFloat(cfg[0].valor) || 10000) : 10000;
    }

    const mensaje = armarMensaje(nivel, estado, monto, motivo);
    const titulo = nivel === 'multa' ? 'Feria del Litoral · Multa aplicada'
                 : nivel === 'duro'  ? 'Feria del Litoral · Aviso importante'
                 : 'Feria del Litoral · Horarios';

    // 4) Aplicar multa a varios.multas (deuda extraordinaria del local)
    if (nivel === 'multa' && monto > 0) {
      const v = await jget(SUPA_URL + '/rest/v1/varios?local=eq.' + local + '&select=multas&limit=1');
      if (Array.isArray(v) && v.length) {
        const nuevo = (Number(v[0].multas || 0)) + monto;
        await fetch(SUPA_URL + '/rest/v1/varios?local=eq.' + local, { method:'PATCH', headers: Object.assign({ Prefer:'return=minimal' }, HJ), body: JSON.stringify({ multas: nuevo }) });
      } else {
        await fetch(SUPA_URL + '/rest/v1/varios', { method:'POST', headers: Object.assign({ Prefer:'return=minimal' }, HJ), body: JSON.stringify({ local: local, llave:0, expensas:0, multas: monto, pagado:0 }) });
      }
    }

    // 5) Registrar la infracción
    await fetch(SUPA_URL + '/rest/v1/seg_infracciones', { method:'POST', headers: Object.assign({ Prefer:'return=minimal' }, HJ),
      body: JSON.stringify({ local, fecha: hoy, tipo, estado, motivo: motivo || null, contador, nivel, multa_monto: monto, mensaje, visto_local:false }) });

    // 6) Avisar al local (push + campanita) reutilizando /api/enviar-push
    try {
      const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
      await fetch(base + '/api/enviar-push', { method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ locales:[local], titulo, body: mensaje, url:'mi-local.html' }) });
    } catch(e){}

    res.status(200).json({ ok:true, nivel, contador, multa: monto });
  } catch(e) {
    res.status(500).json({ ok:false, error: e.message });
  }
};
