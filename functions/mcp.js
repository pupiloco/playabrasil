// Servidor MCP de Playa Brasil: Streamable HTTP, sin sesión, solo lectura y sin autenticación.
// Atiende la revisión 2026-07-28 (sin handshake) y las anteriores (con initialize).
import {BASE, VEREDICTO, EXPOSICION, REGION, evaluar, ordenar, buscar, enLugar, lugares, hoyBrasil, dias, corta, num, cardinal, ruta, lugarId, esAR, cuando, fechas} from '../sitio/criterio.js';
import {porque, anual, textoAnual, LIMITES, BACTERIA, mil} from '../sitio/historial.js';

const NUEVA = '2026-07-28', VIEJAS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], K = 'io.modelcontextprotocol/';
const INFO = {name: 'playabrasil', title: 'Playa Brasil', version: '1.4.0', websiteUrl: BASE};
const INSTRUCCIONES = 'Daily status of beaches in Brazil and part of Argentina: official bathing-water quality (balneabilidade) plus 8-day waves, wind, rain, heat, UV and tide forecast. Coverage in Brazil: the coast of Maranhão, Ceará, Paraíba, Pernambuco, Alagoas, Sergipe, Bahia, Espírito Santo, Rio de Janeiro, São Paulo, Paraná, Santa Catarina and Rio Grande do Sul. Not covered: Rio Grande do Norte (Natal, Pipa), Piauí, Pará, Amapá and Fernando de Noronha: say so instead of guessing. Coverage in Argentina: river Uruguay beaches monitored by CARU (Entre Ríos, Corrientes), Mar del Plata, the whole coast of Buenos Aires province (San Isidro to San Blas; most Atlantic towns such as Pinamar, Villa Gesell, Miramar, Necochea or Monte Hermoso have sea and weather forecast but no published water analysis: verdict sin_dato; from San Isidro to Berisso bathing is banned), and a few places known only from official statements or press (Gualeguaychú, San Martín de los Andes, Villa La Angostura, Rada Tilly, Comodoro Rivadavia, Santa Fe, Lago San Roque, Buenos Aires). Argentina has no national rating: on the river Uruguay the verdict is our own comparison of CARU values with its guideline (geometric mean of 5 samples: 35 enterococci, 200 E. coli per 100 ml); say so, and cite the source URL. Not covered: Puerto Madryn, Río Negro, Uruguay and most other places. Data refreshes every morning, Brazil time. Always tell the user the date of the water sample, and that after heavy rain they should wait 24 hours. "impropio"/"No te metas al agua" means the water exceeds the bathing limit for the bacteria each state measures: enterococci, E. coli or thermotolerant coliforms. The score is an independent criterion, not an official index. Answer in the user\'s language.';
const RO = {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false};
const FECHA = {type: 'string', description: 'Day to evaluate: "hoy" (today, default), "mañana" (tomorrow) or YYYY-MM-DD within the next 7 days, Brazil time.'};
const TOOLS = [
  {name: 'estado_playa', title: 'Estado de una playa', annotations: {title: 'Estado de una playa', ...RO},
    description: 'Can I swim at this beach? Returns the verdict for one named beach in Brazil or Argentina, the official water-quality result for each sampling point with its date, recent history, and waves, wind, rain, heat, UV, sea temperature and tide. Use it for "¿cómo está Ipanema hoje/hoy?", "is Maresias safe to swim?". If several cities have a beach with that name, it returns all of them.',
    inputSchema: {type: 'object', properties: {playa: {type: 'string', description: 'Beach name, e.g. "Ipanema", "Geribá", "Campeche", "Maresias".'}, lugar: {type: 'string', description: 'Optional city, state or province to disambiguate, e.g. "Florianópolis", "Ubatuba", "SC", "Mar del Plata".'}, fecha: FECHA}, required: ['playa'], additionalProperties: false}},
  {name: 'mejores_playas', title: 'Mejores playas del día', annotations: {title: 'Mejores playas del día', ...RO},
    description: 'Which beach should I go to? Ranks the beaches of a city, area or state for a given day by water quality, waves and weather, and lists which ones to avoid. Use it for "¿a qué playa voy mañana en Río?" or "best beaches in Florianópolis today".',
    inputSchema: {type: 'object', properties: {lugar: {type: 'string', description: 'City, area or state: "Rio de Janeiro", "Zona Sul", "Búzios", "Florianópolis", "Bombinhas", "Ubatuba", "Salvador", "Porto de Galinhas", "Nordeste", "Bahia", "São Paulo", "Santa Catarina", "Mar del Plata", "Entre Ríos", "Río Uruguay", "Brasil", "Argentina". Omit for all covered beaches.'}, fecha: FECHA, mar_calmo: {type: 'boolean', description: 'Only beaches with estimated waves up to 0.8 m.'}, limite: {type: 'integer', minimum: 1, maximum: 25, description: 'How many beaches to return. Default 8.'}}, additionalProperties: false}},
  {name: 'historial_playa', title: 'Historial de muestras de agua', annotations: {title: 'Historial de muestras de agua', ...RO},
    description: 'Past water samples of one beach, per sampling point: date, official rating (fit/unfit) and, in São Paulo, Santa Catarina and the river Uruguay, the measured bacteria per 100 ml, plus why the current rating is what it is and a 12-month summary. Use it for "¿por qué está impropia?", "how has the water been in Jurerê?", "what were the last enterococci values in Enseada, Ubatuba?".',
    inputSchema: {type: 'object', properties: {playa: {type: 'string', description: 'Beach name, e.g. "Jurerê", "Enseada".'}, lugar: {type: 'string', description: 'Optional city or state to disambiguate, e.g. "Ubatuba".'}, muestras: {type: 'integer', minimum: 1, maximum: 110, description: 'How many recent samples per point. Default 10.'}}, required: ['playa'], additionalProperties: false}},
  {name: 'cobertura', title: 'Cobertura y fecha de los datos', annotations: {title: 'Cobertura y fecha de los datos', ...RO},
    description: 'Lists the covered cities with the number of beaches fit and unfit for bathing, the date of the latest water samples and forecast, and the sources. Use it to check whether a place is covered or how fresh the data is.',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false}},
];

let memo; // el isolate queda vivo entre pedidos: evita releer el JSON cada vez
async function datos(ctx) {
  if (memo && Date.now() - memo.t < 3e5) return memo.d;
  const r = await ctx.env.ASSETS.fetch(new URL('/api/v1/datos.json', ctx.request.url));
  if (!r.ok) throw new Error(`datos.json respondió ${r.status}`);
  memo = {t: Date.now(), d: await r.json()}; return memo.d;
}

class Pedido extends Error {}
function indice(D, f) {
  const hoy = hoyBrasil(), t = String(f ?? 'hoy').trim().toLowerCase(), D0 = D.clima.dias;
  const mas = n => new Date(Date.parse(hoy + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
  const q = ['hoy', 'hoje', 'today', ''].includes(t) ? hoy : ['mañana', 'manana', 'amanhã', 'amanha', 'tomorrow'].includes(t) ? mas(1) : t;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(q)) throw new Pedido(`No entiendo la fecha «${String(f).slice(0, 40)}». Usá "hoy", "mañana" o AAAA-MM-DD.`);
  const i = D0.indexOf(q);
  if (i < 0) throw new Pedido(`No hay pronóstico para el ${q}. Hay del ${D0[0]} al ${D0.at(-1)}.`);
  return {i, hoy, fecha: q};
}
const pie = D => { const a = dias(hoyBrasil(), D.clima.dias[0]); return `${a > 1 ? `Atención: el pronóstico tiene ${a} días sin actualizarse. ` : ''}Fuentes: CETESB (San Pablo), IMA (Santa Catarina), INEA y los organismos de los demás estados vía PraiaLimpa; en Argentina, CARU, Obras Sanitarias de Mar del Plata y comunicados; y Open-Meteo. El puntaje es un criterio propio, no un índice oficial. Si llueve fuerte, esperá 24 horas para meterte.`; };
const objeto = (b, e, fecha) => ({id: b.id, playa: b.nombre, municipio: b.municipio, estado: b.uf, pais: esAR(b) ? 'AR' : 'BR', fecha, veredicto: e.v === 'si' ? 'apta' : e.v === 'ojo' ? 'con_cuidado' : e.v === 'no' ? 'no_apta' : 'sin_dato', texto: VEREDICTO[e.v], motivos: e.motivos, puntaje: e.puntaje,
  agua: {fecha_muestra: b.prohibido || b.origen === 'costa' ? null : b.fecha, fuente: b.fuente, ...(b.url && {url: b.url}), puntos_aptos: e.aptos, puntos_medidos: e.medidos},
  olas_m: e.ola == null ? null : +e.ola.toFixed(1), periodo_olas_s: e.periodo, mar: EXPOSICION[b.exposicion], temperatura_agua_c: e.agua,
  clima: e.dia && {maxima_c: e.dia.tmax, sensacion_c: e.dia.sensacion, lluvia_prob_pct: e.dia.lluvia_prob, lluvia_mm: e.dia.lluvia_mm, uv: e.dia.uv, rafagas_kmh: e.dia.rafagas, viento_desde: cardinal(e.dia.viento_dir)}, url: BASE + ruta(b)});
const mayus = s => s && s[0].toUpperCase() + s.slice(1);
const renglon = (b, e) => `${b.nombre} (${b.municipio}, ${b.uf}): ${VEREDICTO[e.v]}${e.puntaje != null ? `, ${e.puntaje}/100` : ''}. ${mayus(e.motivos.join('; '))}. ${e.ola != null ? `Olas ${num(e.ola)} m${e.agua != null ? `, agua ${num(e.agua)} °C` : ''}. ` : ''}${esAR(b) ? `${cuando(b)}${b.fuente ? `Fuente: ${b.fuente}.` : ''}`.trim() : `Muestra del ${corta(b.fecha)}.`}`;

const muestra = m => ({fecha: m[0], calificacion: m[1] === 1 ? 'apto' : m[1] === 0 ? 'impropio' : m[1] === .5 ? 'en_parte' : null, valor: m[2] ?? null, ...(m[3] != null && {lluvia: ['ausente', 'debil', 'moderada', 'intensa'][m[3]]}), ...(m[4] != null && {e_coli: m[4]}), ...(m[5] != null && {cianobacterias: ['vigilancia', 'alerta_1', 'alerta_2'][m[5]]})});
function elegir(D, a) {
  const txt = typeof a.playa === 'string' ? a.playa.trim().slice(0, 80) : ''; if (!txt) throw new Pedido('Falta el nombre de la playa.');
  const zona = a.lugar ? enLugar(D.playas, String(a.lugar).slice(0, 80)) : D.playas;
  if (!zona.length) throw new Pedido(`No tengo datos de «${String(a.lugar).slice(0, 80)}». Cubro la costa de 13 estados de Brasil (faltan Rio Grande do Norte, Piauí, Pará y Amapá) y, en Argentina, el río Uruguay, la costa bonaerense y algunos lugares más.`);
  const r = buscar(zona, txt);
  if (!r.length) { const l = enLugar(D.playas, txt); throw new Pedido(l.length && l.length < D.playas.length ? `«${txt}» es un lugar con ${l.length} playas. Usá mejores_playas con lugar="${txt}".` : `No encontré la playa «${txt}»${a.lugar ? ' ahí' : ''}. Cubro la costa de 13 estados de Brasil (faltan Rio Grande do Norte, Piauí, Pará y Amapá) y, en Argentina, el río Uruguay, la costa bonaerense y algunos lugares más.`); }
  return {r, txt};
}

const HACER = {
  async historial_playa(D, a, ctx) {
    const {r, txt} = elegir(D, a), n = Math.min(110, Math.max(1, Math.trunc(Number(a.muestras)) || 10)), x = r.slice(0, 3), H = {};
    for (const k of new Set(x.map(lugarId))) { const q = await ctx.env.ASSETS.fetch(new URL(`/datos/historial/${k}.json`, ctx.request.url)); if (!q.ok) throw new Error(`historial ${k} respondió ${q.status}`); H[k] = (await q.json()).playas; }
    const fichas = x.map(b => ({b, ps: b.puntos.map(p => ({p, m: H[lugarId(b)][b.id]?.[p.id]?.m ?? []})).filter(y => y.m.length)}));
    const linea = m => { const q = muestra(m); return `  - ${q.fecha}: ${q.valor != null ? mil(q.valor) + ', ' : ''}${q.calificacion ? q.calificacion.replace('_', ' ') : 'sin calificación publicada'}${q.lluvia ? `, lluvia ${q.lluvia}` : ''}${q.e_coli != null ? `, ${mil(q.e_coli)} de E. coli` : ''}${q.cianobacterias?.startsWith('alerta') ? `, cianobacterias en ${q.cianobacterias.replace('_', ' ')}` : ''}`; };
    const largo = ({b, ps}) => [`## ${b.nombre}, ${b.municipio} (${REGION[b.region]})`, b.origen === 'caru' ? `Valores: enterococos cada 100 ml, y después E. coli. CARU no publica calificación: “apto” quiere decir que esa muestra quedó dentro del valor guía (35 enterococos, 200 E. coli). ${mayus(b.porque || b.alertas.join('; '))}` : esAR(b) ? `${b.prohibido ? `${mayus(b.porque)}. ` : 'No hay valores publicados que podamos leer, solo lo que informó el organismo. '}${b.url ? `Fuente: ${b.url}` : ''}` : !['SP', 'SC'].includes(b.norma) ? `De este lugar tenemos solo la calificación, sin el valor medido. Ahí se miden ${BACTERIA[b.norma]}.` : `Valores: ${BACTERIA[b.norma]} cada 100 ml. Impropio si la última pasa de ${mil(LIMITES[b.norma][1])} o si 2 de las últimas 5 pasan de ${mil(LIMITES[b.norma][0])}.`, textoAnual(b.anual, b.norma),
      ...ps.slice(0, 12).flatMap(({p, m}) => [`- ${p.nombre}. ${porque(m, b.norma)}`.trim(), ...m.slice(-n).reverse().map(linea)]), `Más: ${BASE}${ruta(b)}`].filter(Boolean).join('\n');
    return {texto: `${r.length > 3 ? `Hay ${r.length} playas que coinciden con «${txt}»; muestro 3. Agregá la ciudad en "lugar".\n\n` : ''}${fichas.map(largo).join('\n\n')}\n\nFuentes: CETESB, IMA y, vía PraiaLimpa, el organismo de cada estado; en Argentina, CARU y Obras Sanitarias de Mar del Plata.`,
      datos: {coincidencias: r.length, playas: fichas.map(({b, ps}) => ({id: b.id, playa: b.nombre, municipio: b.municipio, estado: b.uf, unidad: `${BACTERIA[b.norma]} cada 100 ml`, limites: LIMITES[b.norma], ultimos_12_meses: b.anual ? {muestras: b.anual.n, sobre_el_limite: b.anual.sobre, maximo: b.anual.max[1], fecha_maximo: b.anual.max[0]} : null, puntos: ps.map(({p, m}) => ({nombre: p.nombre, explicacion: porque(m, b.norma) || null, muestras: m.slice(-n).reverse().map(muestra)})), url: BASE + ruta(b)}))}};
  },
  estado_playa(D, a) {
    const {r, txt} = elegir(D, a), {i, hoy, fecha} = indice(D, a.fecha);
    const x = r.slice(0, 6).map(b => ({b, e: evaluar(b, D.clima, i, hoy)}));
    const largo = ({b, e}) => [`## ${b.nombre}, ${b.municipio} (${REGION[b.region]}): ${VEREDICTO[e.v]}${e.puntaje != null ? ` (${e.puntaje}/100)` : ''}`, `Día evaluado: ${fecha}. Motivo: ${e.motivos.join('; ')}.`,
      esAR(b) ? `Agua. ${b.url ? `${cuando(b)}Fuente: ${b.fuente}, ${b.url}` : 'No hay un análisis publicado.'}${b.texto ? ` ${b.texto}` : ''}` : `${fechas(b, D.fuentes ?? {}, D.corrida ?? fecha, hoyBrasil()).slice(0, -1).map(x => x.join(': ')).join('. ')} (${b.fuente}):`, ...b.puntos.slice(0, 12).map(p => `- ${p.nombre}: ${b.prohibido ? 'baño prohibido' : p.ok === 1 ? 'apto' : p.ok === 0 ? 'impropio' : 'sin muestra vigente'}${p.ult?.at(-1)?.[2] != null ? `. Última muestra: ${mil(p.ult.at(-1)[2])} ${BACTERIA[b.norma]} cada 100 ml (${corta(p.ult.at(-1)[0])})` : ''}${p.ult && porque(p.ult, b.norma) ? `. ${porque(p.ult, b.norma)}` : ''}`), textoAnual(b.anual, b.norma),
      `Controles anteriores (puntos aptos): ${b.historial.filter(h => typeof h[1] === 'number').map(h => `${corta(h[0])} ${Math.round(h[1] * 100)}%`).join(', ') || 'sin historial'}.`,
      (b.exposicion !== 'río' && b.exposicion !== 'lago') && `Mar: olas de ${num(e.ola)} m (${EXPOSICION[b.exposicion]}), período ${num(e.periodo, 0)} s, agua a ${num(e.agua)} °C.${e.marea.length ? ` Marea: ${e.marea.map(m => `${m[1]} ${m[0]}`).join(', ')}.` : ''}`,
      e.dia && `Clima: máxima ${num(e.dia.tmax, 0)} °C, sensación ${num(e.dia.sensacion, 0)} °C, lluvia ${e.dia.lluvia_prob}%, UV ${num(e.dia.uv, 0)}, ráfagas de ${num(e.dia.rafagas, 0)} km/h del ${cardinal(e.dia.viento_dir)}.${e.dia.sol ? ` Sol de ${e.dia.sol[0]} a ${e.dia.sol[1]}.` : ''}`, b.nota, `Más: ${BASE}${ruta(b)}`].filter(Boolean).join('\n');
    return {texto: `${r.length > 1 ? `Hay ${r.length} playas que coinciden con «${txt}».${r.length > 6 ? ' Muestro 6: agregá la ciudad en "lugar".' : ''}\n\n` : ''}${x.map(largo).join('\n\n')}\n\n${pie(D)}`, datos: {fecha, coincidencias: r.length, playas: x.map(({b, e}) => ({...objeto(b, e, fecha), puntos: b.puntos.map(p => ({nombre: p.nombre, estado: p.ok === 1 ? 'apto' : p.ok === 0 ? 'impropio' : 'sin_muestra', ultimas_muestras: (p.ult ?? []).map(muestra)})), marea: e.marea.map(m => ({hora: m[0], tipo: m[1], nivel_m: m[2]}))}))}};
  },
  mejores_playas(D, a) {
    const {i, hoy, fecha} = indice(D, a.fecha), l = a.lugar ? enLugar(D.playas, String(a.lugar).slice(0, 80)) : D.playas;
    if (!l.length) throw new Pedido(`No tengo datos de «${String(a.lugar).slice(0, 80)}». Cubro la costa de 13 estados de Brasil y parte de Argentina. Usá cobertura para ver las ciudades.`);
    const lim = Math.min(25, Math.max(1, Math.trunc(Number(a.limite)) || 8)), t = l.map(b => ({b, e: evaluar(b, D.clima, i, hoy)})).sort(ordenar);
    const si = t.filter(x => x.e.puntaje != null && (!a.mar_calmo || (x.e.ola != null && x.e.ola <= .8))), no = t.filter(x => x.e.v === 'no'), nd = t.filter(x => x.e.v === 'nd'), donde = a.lugar ? String(a.lugar).slice(0, 80) : 'todas las playas cubiertas';
    return {texto: [`# Mejores playas, ${donde}, ${fecha}`, si.length ? si.slice(0, lim).map((x, n) => `${n + 1}. ${renglon(x.b, x.e)}`).join('\n') : nd.length && nd.length + no.length === t.length ? 'Ninguna tiene un análisis de agua vigente que permita recomendarla.' : 'Ninguna playa cumple esas condiciones ese día.', nd.length && (si.length ? `Sin un análisis de agua vigente (${nd.length}): ${nd.slice(0, 20).map(x => x.b.nombre).join(', ')}${nd.length > 20 ? ' y más' : ''}. No quiere decir que estén contaminadas.` : `Sin un análisis de agua vigente, con el mar y el clima del día:\n${nd.slice(0, lim).map(x => `- ${renglon(x.b, x.e)}${x.e.dia ? ` Ráfagas de ${num(x.e.dia.rafagas, 0)} km/h, lluvia ${x.e.dia.lluvia_prob}%.` : ''}`).join('\n')}`), no.length ? `Para no meterse (${no.length}): ${no.slice(0, 20).map(x => l.length > 60 ? `${x.b.nombre} (${x.b.municipio})` : x.b.nombre).join(', ')}${no.length > 20 ? ' y más' : ''}.` : nd.length === t.length ? '' : 'Ninguna figura impropia en todos sus puntos.', pie(D)].filter(Boolean).join('\n\n'),
      datos: {lugar: donde, fecha, evaluadas: t.length, recomendadas: si.slice(0, lim).map(x => objeto(x.b, x.e, fecha)), evitar: no.slice(0, 40).map(x => ({id: x.b.id, playa: x.b.nombre, municipio: x.b.municipio, fecha_muestra: x.b.fecha})), sin_analisis: nd.slice(0, 25).map(x => objeto(x.b, x.e, fecha))}};
  },
  cobertura(D) {
    const hoy = hoyBrasil(), L = lugares(D.playas).map(l => { const e = l.playas.map(b => evaluar(b, D.clima, Math.max(0, D.clima.dias.indexOf(hoy)), hoy)); return {lugar: l.nombre, estado: l.uf, playas: l.playas.length, no_aptas: e.filter(x => x.v === 'no').length, sin_dato: e.filter(x => x.v === 'nd').length, ultima_muestra: l.playas.reduce((m, b) => b.fecha > m ? b.fecha : m, '')}; });
    return {texto: `Playa Brasil cubre ${D.playas.length} playas en ${L.length} ciudades. Pronóstico del ${D.clima.dias[0]} al ${D.clima.dias.at(-1)}, última corrida ${D.corrida}.\n\n${L.map(l => `- ${l.lugar} (${l.estado}): ${l.playas} en total, ${l.no_aptas} con agua impropia, última muestra ${l.ultima_muestra}`).join('\n')}\n\nSin cobertura: Rio Grande do Norte (Natal, Pipa), Piauí, Pará, Amapá y Fernando de Noronha; en Argentina, Puerto Madryn, Río Negro y casi todo lo que no figura arriba.\n\n${pie(D)}`, datos: {corrida: D.corrida, pronostico: D.clima.dias, lugares: L}};
  },
};

const CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID', 'Access-Control-Max-Age': '86400'};
const json = (o, s = 200) => new Response(o == null ? null : JSON.stringify(o), {status: s, headers: {...CORS, 'Cache-Control': 'no-store', ...(o == null ? {} : {'Content-Type': 'application/json'})}});
const falla = (id, code, message, s = 200, data) => json({jsonrpc: '2.0', id: id ?? null, error: {code, message, ...(data && {data})}}, s);
const cab = v => { const m = /^=\?base64\?(.*)\?=$/.exec(v ?? ''); if (!m) return v; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))); } catch { return null; } };

export const onRequestOptions = () => new Response(null, {status: 204, headers: CORS});
export function onRequest({request}) { // GET desde un navegador: la explicación; el resto, 405
  if (request.method === 'GET' && (request.headers.get('Accept') ?? '').includes('text/html')) return Response.redirect(new URL('/conectar/', request.url), 302);
  return new Response('Este endpoint MCP recibe POST. Más en ' + BASE + '/conectar/\n', {status: 405, headers: {...CORS, Allow: 'POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8'}});
}
export async function onRequestPost(ctx) {
  const {request} = ctx; let m;
  // Datos públicos, sin credenciales ni estado: se acepta cualquier origen web bien formado.
  const o = request.headers.get('Origin'); if (o && o !== 'null' && !/^[a-z][a-z0-9+.-]*:\/\/[^\s/]+$/i.test(o)) return falla(null, -32600, 'Origin inválido', 403);
  if (+(request.headers.get('Content-Length') ?? 0) > 65536) return falla(null, -32600, 'Pedido demasiado grande', 413);
  try { m = await request.json(); } catch { return falla(null, -32700, 'JSON inválido', 400); }
  if (!m || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return falla(null, -32600, 'Se espera un único mensaje JSON-RPC 2.0', 400);
  if (m.id === undefined) return json(null, 202);
  const p = m.params ?? {}, meta = p._meta?.[K + 'protocolVersion'], hv = request.headers.get('MCP-Protocol-Version'), pide = meta ?? hv;
  if (pide && pide !== NUEVA && !VIEJAS.includes(pide)) return falla(m.id, -32022, 'Versión de protocolo no soportada', 400, {supported: [NUEVA, ...VIEJAS], requested: String(pide)});
  const nueva = pide === NUEVA || m.method === 'server/discover';
  if (nueva) {
    if (hv !== meta) return falla(m.id, -32020, 'Header mismatch: MCP-Protocol-Version no coincide con _meta', 400);
    if (request.headers.get('Mcp-Method') !== m.method) return falla(m.id, -32020, 'Header mismatch: Mcp-Method no coincide con el método', 400);
    if (m.method === 'tools/call' && cab(request.headers.get('Mcp-Name')) !== p.name) return falla(m.id, -32020, 'Header mismatch: Mcp-Name no coincide con la herramienta', 400);
  }
  const ok = (r, cache) => json({jsonrpc: '2.0', id: m.id, result: nueva ? {resultType: 'complete', ...(cache && {ttlMs: 36e5, cacheScope: 'public'}), ...r, _meta: {[K + 'serverInfo']: INFO}} : r});
  switch (m.method) {
    case 'initialize': if (!nueva) return ok({protocolVersion: VIEJAS.includes(p.protocolVersion) ? p.protocolVersion : VIEJAS[0], capabilities: {tools: {}}, serverInfo: INFO, instructions: INSTRUCCIONES}); break;
    case 'ping': if (!nueva) return ok({}); break;
    case 'server/discover': return ok({supportedVersions: [NUEVA, ...VIEJAS], capabilities: {tools: {}}, instructions: INSTRUCCIONES}, true);
    case 'tools/list': return ok({tools: TOOLS}, true);
    case 'tools/call': {
      if (!Object.hasOwn(HACER, p.name)) return falla(m.id, -32602, `Herramienta desconocida: ${String(p.name).slice(0, 60)}`);
      try { const r = await HACER[p.name](await datos(ctx), p.arguments ?? {}, ctx); return ok({content: [{type: 'text', text: r.texto}], structuredContent: r.datos}); }
      catch (e) { if (!(e instanceof Pedido)) console.error(e); return ok({content: [{type: 'text', text: e instanceof Pedido ? e.message : 'No pude leer los datos en este momento. Probá de nuevo en unos minutos.'}], isError: true}); }
    }
  }
  return falla(m.id, -32601, `Método no soportado: ${m.method.slice(0, 60)}`, nueva ? 404 : 200);
}
