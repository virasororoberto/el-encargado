// Mi Caja · Cargar mercadería con una foto.
// El dueño saca una foto de la hoja o el remito; la IA (Gemini, plan gratis de Google) arma la lista
// de artículos y la devuelve. No carga nada: el dueño la revisa en pantalla y recién ahí se suma al stock
// (mc_ingreso). La clave de la IA vive solo acá (GEMINI_API_KEY en Vercel).

const SUPA_URL = 'https://gygjvlrudrqtwoqblywj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd5Z2p2bHJ1ZHJxdHdvcWJseXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkzMDAwMjEsImV4cCI6MjEwNDg3NjAyMX0.BJGAV_csE4bQYJX9Jgdik8ZLlLgT028lW7g8Pd_zhlo';
const MODELOS = process.env.IA_MODELO ? [process.env.IA_MODELO] : ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

async function rpc(fn, args) {
  const r = await fetch(SUPA_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  return r.json();
}

const INSTRUCCION = [
  'Sos un asistente que pasa a una lista el stock o la mercadería que entró a un local de ropa o calzado, a partir de la foto de una hoja escrita a mano o de un remito.',
  'Devolvé un renglón por cada combinación de artículo, color y talle, con la cantidad de unidades.',
  'Reglas de lectura de las hojas a mano:',
  '- "Art X" o "Art. X" es el nombre o número del artículo. Usá "Art. X" como nombre.',
  '- Después del artículo puede venir un color (negro, chocolate, beige, gris, suela, etc.) y una lista de talles separados por guiones, puntos o espacios.',
  '- Cada talle es 1 unidad, salvo que tenga un número escrito arriba o un número entre paréntesis arriba: ese número es la cantidad de ese talle.',
  '- "36-40" es una lista de dos talles (36 y 40), no un rango.',
  '- Ignorá todo lo que esté tachado.',
  '- Si la hoja tiene títulos como "Stock dama" o "Stock hombre", ponelos como rubro (por ejemplo "Calzado dama").',
  'Si es un remito o factura impresa, tomá artículo, color, talle, cantidad y el precio unitario como costo.',
  'Si un precio de venta o costo no figura, dejalo en 0. No inventes artículos, colores, talles ni precios.',
  'Si algo no se lee seguro, ponelo igual y marcá duda: true.',
  'Respondé solo con JSON.'
].join('\n');

const FORMA = '{"items":[{"nombre":"Art. 123","rubro":"Calzado dama","color":"Negro","talle":"38","cantidad":1,"precio":0,"costo":0,"duda":false}]}';

function leerJson(texto) {
  let t = String(texto || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  return JSON.parse(t);
}
const n0 = v => { const n = Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')); return isFinite(n) && n > 0 ? n : 0; };
const txt = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

async function leerFoto(b64, mime) {
  let ultimo = 'sin modelo';
  for (const modelo of MODELOS) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 50000);
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: INSTRUCCION }] },
          contents: [{ role: 'user', parts: [
            { inline_data: { mime_type: mime, data: b64 } },
            { text: 'Pasá esta hoja a la lista. Respondé solo con JSON de esta forma: ' + FORMA }
          ] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 8000, responseMimeType: 'application/json' }
        }),
        signal: ctl.signal
      });
      const raw = await r.text(); let j = null; try { j = JSON.parse(raw); } catch (e) {}
      if (r.status === 429) { const e = new Error('cuota'); e.cuota = true; throw e; }
      if (r.status === 404) { ultimo = 'modelo ' + modelo + ' no disponible'; continue; }
      if (r.status !== 200 || !j) { ultimo = 'gemini ' + r.status; continue; }
      const c = (j.candidates || [])[0];
      if (!c || !c.content || !c.content.parts) { ultimo = 'sin respuesta'; continue; }
      const salida = c.content.parts.filter(x => typeof x.text === 'string' && !x.thought).map(x => x.text).join('');
      const out = leerJson(salida);
      if (!out || !Array.isArray(out.items)) { ultimo = 'formato'; continue; }
      return out.items;
    } finally { clearTimeout(t); }
  }
  throw new Error(ultimo);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const token = body && typeof body.token === 'string' ? body.token : '';
  const b64 = body && typeof body.imagen === 'string' ? body.imagen : '';
  const mime = body && /^image\/(jpeg|png|webp)$/.test(body.mime || '') ? body.mime : 'image/jpeg';
  if (!/^[a-f0-9]{64}$/.test(token)) { res.status(400).json({ ok: false, error: 'Entrá de nuevo a Mi Caja.' }); return; }
  if (!b64 || b64.length > 4200000) { res.status(400).json({ ok: false, error: 'La foto no llegó o es muy pesada. Probá de nuevo.' }); return; }
  if (!process.env.GEMINI_API_KEY) { res.status(200).json({ ok: false, error: 'La lectura de fotos todavía no está configurada.' }); return; }

  let p;
  try { p = await rpc('mc_foto_permiso', { p_token: token }); } catch (e) { res.status(200).json({ ok: false, error: 'No pude verificar tu sesión. Probá de nuevo.' }); return; }
  if (!p || !p.ok) { res.status(200).json({ ok: false, error: (p && p.error === 'SESION_VENCIDA') ? 'Entrá de nuevo a Mi Caja.' : ((p && p.error) || 'No se pudo.') }); return; }

  try {
    const items = (await leerFoto(b64, mime)).map(x => ({
      nombre: txt(x.nombre, 120), rubro: txt(x.rubro, 60), color: txt(x.color, 60), talle: txt(x.talle, 20),
      cantidad: Math.round(n0(x.cantidad)) || 1, precio: n0(x.precio), costo: n0(x.costo), duda: !!x.duda
    })).filter(x => x.nombre);
    res.status(200).json({ ok: true, items, quedan: p.quedan });
  } catch (e) {
    res.status(200).json({ ok: false, error: e.cuota ? 'La lectura de fotos está saturada por hoy. Probá más tarde o cargalo a mano.' : 'No pude leer la foto. Probá con más luz y la hoja derecha.' });
  }
};
