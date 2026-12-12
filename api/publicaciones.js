// Mi Local · Sección comercial con IA.
// POST /api/publicaciones  { local, clave, nuevas }
// Elige los 3 productos más baratos del local que se pueden publicar, devuelve las
// publicaciones guardadas y, si faltan o cambiaron (o el local pide nuevas), las escribe
// con Gemini (plan gratis de Google) y las guarda. La clave de la IA vive solo acá
// (variable GEMINI_API_KEY en Vercel); el navegador nunca la ve. El precio y la ubicación no los escribe la IA:
// el navegador los agrega desde el producto real.

const crypto = require('crypto');
const S = require('./_seo');

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
// La misma clave pública que ya usan las páginas del sitio (no da permisos especiales).
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
// Modelos del plan gratis de Gemini, en orden. IA_MODELO en Vercel permite cambiarlo sin tocar código.
const MODELOS = process.env.IA_MODELO ? [process.env.IA_MODELO] : ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MODELO = MODELOS[0];
const CANTIDAD = 3;

function num(v) { const n = parseInt(String(v == null ? '' : v).replace(/[^\d]/g, ''), 10); return n > 0 ? n : 0; }
function limpio(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

// Mismo criterio que la pantalla: activo, con precio, con foto, sin aviso de la administración y no agotado.
function publicable(p) {
  return String(p.estado || 'ACTIVO').toUpperCase() === 'ACTIVO'
    && Number(p.precio) > 0
    && String(p.foto || '').split(',')[0].trim() !== ''
    && !p.aviso_admin
    && String(p.stock || '').toUpperCase() !== 'AGOTADO';
}
function masBaratos(ps) {
  return ps.filter(publicable)
    .sort((a, b) => (Number(a.precio) - Number(b.precio)) || ((Number(a.orden) || 0) - (Number(b.orden) || 0)) || String(a.id).localeCompare(String(b.id)))
    .slice(0, CANTIDAD);
}
function firma(p) {
  const base = [p.titulo, p.descripcion, p.talles, Number(p.precio) || 0, Number(p.precio_antes) || 0, String(p.foto || '').split(',')[0].trim()].map(limpio).join('|');
  return crypto.createHash('sha256').update(base).digest('hex').slice(0, 24);
}

async function rpc(nombre, body) {
  const r = await fetch(SUPA_URL + '/rest/v1/rpc/' + nombre, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY },
    body: JSON.stringify(body)
  });
  const t = await r.text();
  if (!r.ok) throw new Error('rpc ' + nombre + ' ' + r.status);
  try { return JSON.parse(t); } catch (e) { return t; }
}

// ===== Controles del texto que devuelve la IA =====
const PROHIBIDO = [
  [/https?:\/\/|www\.|\b[\w-]+\.(com|ar|net|org|shop|store)\b|wa\.me/i, 'link'],
  [/whats\s?app|wsp|\bwpp\b|telegram|instagram|facebook/i, 'red o mensajería'],
  [/@\w|#\w/, 'usuario o hashtag'],
  [/\d[\d\s().-]{6,}\d/, 'teléfono'],
  [/\$\s?\d|\d\s?(pesos|ars)\b/i, 'precio']
];
// Cosas que la IA no puede afirmar si no están en los datos del producto.
// Palabras enteras, o comienzos de palabra (descuent-o/os, ofert-a/ón...).
const INVENTABLE = new RegExp('(?<![\\p{L}\\d])(?:' + [
  'descuent\\p{L}*', 'rebaj\\p{L}*', 'ofert\\p{L}*', 'promo\\p{L}*', 'liquidaci\\p{L}*', '2\\s?x\\s?1', '3\\s?x\\s?2',
  'cuotas?', 'env[ií]o\\p{L}*', 'gratis', 'garant[ií]a\\p{L}*', 'importad\\p{L}*', 'artesanal\\p{L}*', 'hecho a mano',
  'algod[oó]n', 'cuero', 'seda', 'lino', 'lana', 'acero', 'oro', 'plata', 'madera', 'vidrio', 'poli[eé]ster', 'jean', 'denim',
  'impermeable', 'stock limitado', '[uú]ltimas unidades', 'nuevo ingreso', 'reci[eé]n llegad\\p{L}*'
].join('|') + ')(?![\\p{L}\\d])', 'giu');
function emojis(s) { const m = String(s).match(/\p{Extended_Pictographic}/gu); return m ? m.length : 0; }

function revisar(it, p) {
  const campos = { titulo: it.titulo, descripcion: it.descripcion, cta: it.cta };
  if (!limpio(it.titulo) || !limpio(it.descripcion) || !limpio(it.cta)) return 'vacío';
  if (limpio(it.titulo).length > 70 || limpio(it.descripcion).length > 400 || limpio(it.cta).length > 120) return 'largo';
  const fuente = (limpio(p.titulo) + ' ' + limpio(p.descripcion) + ' ' + limpio(p.talles)).toLowerCase();
  for (const k in campos) {
    const v = String(campos[k] || '');
    for (const [re, motivo] of PROHIBIDO) if (re.test(v)) return motivo + ' en ' + k;
    if (emojis(v) > 2) return 'emojis en ' + k;
    if (v.indexOf('%') >= 0 && fuente.indexOf('%') < 0) return 'porcentaje en ' + k;
    const m = v.toLowerCase().match(INVENTABLE);
    if (m) for (const w of m) if (fuente.indexOf(w.toLowerCase()) < 0) return 'dato no confirmado: ' + w;
  }
  return '';
}

const SISTEMA = [
  'Sos redactor publicitario de un paseo de compras de Santa Fe, Argentina (Feria del Litoral).',
  'Escribís publicaciones cortas para que cada local las pegue en Facebook Marketplace, grupos de compra y venta, Instagram y estados de WhatsApp.',
  'Escribís en español rioplatense, con voseo, cálido y vendedor, sin exagerar.',
  '',
  'Para cada producto devolvés:',
  '- titulo: comercial, en MAYÚSCULAS, de 3 a 7 palabras, sin emojis.',
  '- descripcion: 1 a 3 oraciones (máximo 300 caracteres) que hagan ganas de comprarlo. Hasta un emoji.',
  '- cta: una oración corta que invite a consultar o a acercarse al local. Hasta un emoji.',
  '',
  'Reglas que no se rompen:',
  '- Usá solo lo que dicen los datos del producto. No inventes materiales, medidas, talles, colores, marcas, origen, garantía, stock, envíos, cuotas, promociones ni descuentos.',
  '- Si el producto tiene poca información, escribí algo general y verdadero (para qué sirve, a quién le puede gustar) sin agregar características.',
  '- No pongas el precio ni el número de local: se agregan aparte.',
  '- No pongas links, direcciones web, teléfonos, WhatsApp, usuarios, arrobas ni hashtags.',
  '- Nada de mayúsculas sostenidas fuera del título, ni signos repetidos, ni palabras clave amontonadas.',
  '- Cada producto con texto propio: no repitas frases entre productos.'
].join('\n');

function pedido(prods, tienda, rubro, anteriores) {
  const datos = prods.map(p => ({
    producto_id: String(p.id),
    titulo: limpio(p.titulo),
    descripcion: limpio(p.descripcion).slice(0, 800),
    talles: limpio(p.talles) || undefined,
    hay_precio_anterior_mas_alto: Number(p.precio_antes) > Number(p.precio) || undefined
  }));
  let txt = 'Local: ' + tienda + (rubro ? ' (rubro: ' + rubro + ')' : '') + '\n\nProductos:\n' + JSON.stringify(datos, null, 2);
  const prev = anteriores.filter(Boolean);
  if (prev.length) {
    txt += '\n\nEstas son las publicaciones que ya tenía. Escribí versiones nuevas, con otro enfoque y otras palabras:\n' +
      JSON.stringify(prev.map(a => ({ producto_id: a.producto_id, titulo: a.titulo, descripcion: a.descripcion, cta: a.cta })), null, 2);
  }
  return txt;
}

const ESQUEMA = {
  type: 'object',
  properties: {
    publicaciones: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          producto_id: { type: 'string' },
          titulo: { type: 'string' },
          descripcion: { type: 'string' },
          cta: { type: 'string' }
        },
        required: ['producto_id', 'titulo', 'descripcion', 'cta'],
        additionalProperties: false
      }
    }
  },
  required: ['publicaciones'],
  additionalProperties: false
};

function sinAdicionales(o) {
  // Gemini no acepta additionalProperties en todos los modelos: se saca del esquema.
  if (Array.isArray(o)) return o.map(sinAdicionales);
  if (!o || typeof o !== 'object') return o;
  const r = {};
  Object.keys(o).forEach(k => { if (k !== 'additionalProperties') r[k] = sinAdicionales(o[k]); });
  return r;
}

function errorCon(msg, extra) { const e = new Error(msg); Object.assign(e, extra || {}); return e; }

async function llamarGemini(modelo, cuerpo) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 40000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify(cuerpo),
      signal: ctl.signal
    });
    const txt = await r.text();
    let j = null; try { j = JSON.parse(txt); } catch (e) { j = null; }
    return { status: r.status, j, txt };
  } finally { clearTimeout(t); }
}

function leerJson(texto) {
  let t = String(texto || '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  return JSON.parse(t);
}

async function escribir(prods, tienda, rubro, anteriores, nota) {
  const texto = pedido(prods, tienda, rubro, anteriores) + (nota ? '\n\n' + nota : '') +
    '\n\nRespondé solo con JSON de esta forma: {"publicaciones":[{"producto_id":"...","titulo":"...","descripcion":"...","cta":"..."}]}';
  const base = {
    systemInstruction: { parts: [{ text: SISTEMA }] },
    contents: [{ role: 'user', parts: [{ text: texto }] }]
  };
  const config = { temperature: 0.8, maxOutputTokens: 3000 };
  // Primero con el formato estructurado actual; si el servicio no lo reconoce, con el anterior.
  const formatos = [
    Object.assign({}, config, { responseFormat: { text: { mimeType: 'application/json', schema: sinAdicionales(ESQUEMA) } } }),
    Object.assign({}, config, { responseMimeType: 'application/json' })
  ];
  let ultimo = null;
  for (const modelo of MODELOS) {
    for (const gc of formatos) {
      const r = await llamarGemini(modelo, Object.assign({}, base, { generationConfig: gc }));
      if (r.status === 429) throw errorCon('cuota gemini', { cuota: true });
      if (r.status === 401 || r.status === 403) throw errorCon('clave gemini ' + r.status, { clave: true });
      if (r.status === 404) { ultimo = 'modelo ' + modelo + ' no disponible'; break; }
      if (r.status === 400) { ultimo = '400 ' + String(r.txt).slice(0, 200); continue; }
      if (r.status !== 200 || !r.j) throw errorCon('gemini ' + r.status);
      if (r.j.promptFeedback && r.j.promptFeedback.blockReason) throw errorCon('bloqueado: ' + r.j.promptFeedback.blockReason);
      const c = (r.j.candidates || [])[0];
      if (!c || !c.content || !c.content.parts) throw errorCon('sin respuesta' + (c && c.finishReason ? ': ' + c.finishReason : ''));
      if (c.finishReason && c.finishReason !== 'STOP') throw errorCon('respuesta incompleta: ' + c.finishReason);
      const salidaTxt = c.content.parts.filter(x => typeof x.text === 'string' && !x.thought).map(x => x.text).join('');
      const j = leerJson(salidaTxt);
      if (!j || !Array.isArray(j.publicaciones)) throw errorCon('formato');
      return { items: j.publicaciones, modelo: r.j.modelVersion || modelo };
    }
  }
  throw errorCon(ultimo || 'gemini sin modelo');
}

async function manejar(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Usá POST' });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const local = num(b.local);
  const clave = limpio(b.clave);
  if (!local || !clave) return res.status(400).json({ ok: false, error: 'Faltan datos' });

  const [ps, guardadas, ts, ls, ru] = await Promise.all([
    S.get('productos?local=eq.' + local + '&select=id,titulo,precio,precio_antes,foto,descripcion,talles,estado,stock,aviso_admin,orden'),
    S.get('publicaciones_ia?local=eq.' + local + '&select=producto_id,firma,titulo,descripcion,cta,creado'),
    S.get('tiendas?local=eq.' + local + '&select=titulo'),
    S.get('locales?local=eq.' + local + '&select=nombre,clave'),
    S.get('rubros?local=eq.' + local + '&select=rubro')
  ]);
  // Mismo control que el ingreso a Mi Local: la clave tiene que ser la de ese local.
  const claveLocal = ls[0] ? String(ls[0].clave == null ? '' : ls[0].clave).replace(/\.0+$/, '').trim() : '';
  if (!claveLocal || claveLocal !== clave.replace(/\.0+$/, '')) return res.status(403).json({ ok: false, error: 'Clave incorrecta' });
  const elegidos = masBaratos(ps);
  const porId = {}; guardadas.forEach(g => { porId[String(g.producto_id)] = g; });
  const salida = () => elegidos.map(p => {
    const g = porId[String(p.id)];
    return g ? { producto_id: String(p.id), titulo: g.titulo, descripcion: g.descripcion, cta: g.cta, ia: true, al_dia: g.firma === firma(p) } : { producto_id: String(p.id), ia: false };
  });
  if (!elegidos.length) return res.json({ ok: true, items: [] });

  const pedirNuevas = !!b.nuevas;
  const faltan = elegidos.filter(p => pedirNuevas || !porId[String(p.id)] || porId[String(p.id)].firma !== firma(p));
  if (!faltan.length) return res.json({ ok: true, items: salida() });
  if (!process.env.GEMINI_API_KEY) return res.json({ ok: true, items: salida(), sin_ia: true });

  // Clave del local + topes de uso (y una sola generación a la vez por local).
  let reserva = '';
  try { reserva = await rpc('ia_reservar', { p_local: local, p_clave: clave }); } catch (e) { reserva = 'error'; }
  if (reserva === 'clave') return res.status(403).json({ ok: false, error: 'Clave incorrecta' });
  if (reserva !== 'ok') {
    const avisos = {
      espera: 'Ya estamos preparando tus publicaciones. Probá de nuevo en un momento.',
      limite: 'Ya generaste publicaciones nuevas 5 veces hoy. Mañana podés pedir más.',
      limite_feria: 'Hoy ya se generaron muchas publicaciones en la Feria. Mañana podés pedir más.',
      error: 'No pudimos preparar publicaciones nuevas ahora. Probá más tarde.'
    };
    return res.json({ ok: true, items: salida(), aviso: avisos[reserva] || avisos.error });
  }

  const tienda = limpio((ts[0] && ts[0].titulo) || String((ls[0] && ls[0].nombre) || '').replace(/^\s*\d+\s*[-–]\s*/, '')) || ('Local ' + local);
  const rubro = limpio(ru[0] && ru[0].rubro);
  const anteriores = pedirNuevas ? faltan.map(p => porId[String(p.id)] ? Object.assign({ producto_id: String(p.id) }, porId[String(p.id)]) : null) : [];

  let buenos = [];
  let modelo = MODELO;
  let nota = '';
  let falla = null;
  for (let intento = 0; intento < 2 && buenos.length < faltan.length; intento++) {
    try {
      const pendientes = faltan.filter(p => !buenos.some(x => x.producto_id === String(p.id)));
      const r = await escribir(pendientes, tienda, rubro, anteriores, nota);
      modelo = r.modelo;
      const motivos = [];
      pendientes.forEach(p => {
        const it = r.items.find(x => String(x.producto_id) === String(p.id));
        if (!it) { motivos.push(String(p.id) + ': falta'); return; }
        const m = revisar(it, p);
        if (m) { motivos.push(String(p.id) + ': ' + m); return; }
        buenos.push({ producto_id: String(p.id), firma: firma(p), titulo: limpio(it.titulo).toUpperCase(), descripcion: limpio(it.descripcion), cta: limpio(it.cta) });
      });
      if (motivos.length) nota = 'En el intento anterior hubo textos que no cumplían las reglas (' + motivos.join('; ') + '). Corregilos y respetá las reglas.';
    } catch (e) {
      console.error('publicaciones: ' + (e && e.message));
      falla = e;
      break;
    }
  }

  if (buenos.length) {
    try {
      await rpc('ia_guardar', { p_local: local, p_clave: clave, p_items: buenos, p_modelo: modelo });
    } catch (e) { console.error('publicaciones guardar: ' + (e && e.message)); }
    buenos.forEach(x => { porId[x.producto_id] = Object.assign({}, x, { creado: new Date().toISOString() }); });
  }
  const resp = { ok: true, items: salida() };
  if (buenos.length < faltan.length && falla && falla.cuota) resp.aviso = 'Hoy se usó todo el cupo gratis de la IA. Mañana podés pedir publicaciones nuevas; mientras tanto te dejamos las que había.';
  else if (buenos.length < faltan.length) resp.aviso = buenos.length ? 'Algunas publicaciones no se pudieron renovar. Te dejamos las anteriores.' : 'No pudimos preparar publicaciones nuevas ahora. Te dejamos las que había.';
  return res.json(resp);
}

module.exports = async (req, res) => {
  try { await manejar(req, res); }
  catch (e) {
    console.error('publicaciones: ' + (e && e.message));
    if (!res.headersSent) res.status(500).json({ ok: false, error: 'No pudimos cargar las publicaciones ahora.' });
  }
};
