// Criterio de decisión. Lo usan la web, las páginas estáticas y el servidor MCP: un solo lugar para cambiarlo.
export const BASE = 'https://playabrasil.com';
export const VEREDICTO = {si: 'Andá', ojo: 'Con cuidado', no: 'No te metas al agua', nd: 'Sin dato'};
export const ORDEN = {si: 0, ojo: 1, nd: 2, no: 3};
/** Quién controla en cada estado, qué bacteria mide y sus límites cada 100 ml: [por muestra, tope de la última]. De norte a sur.
 *  RJ: ciudad de Río y Búzios. RI: el resto del estado de Río, donde el INEA usa una u otra según el lugar. */
export const ESTADO = {
  MA: {n: 'Maranhão', org: 'SEMA', bac: 'enterococos', lim: [100, 400]}, CE: {n: 'Ceará', org: 'SEMACE', bac: 'coliformes termotolerantes', lim: [1000, 2500]},
  PB: {n: 'Paraíba', org: 'SUDEMA', bac: 'coliformes termotolerantes', lim: [1000, 2500]}, PE: {n: 'Pernambuco', org: 'CPRH', bac: 'coliformes termotolerantes', lim: [1000, 2500]},
  AL: {n: 'Alagoas', org: 'IMA de Alagoas', bac: 'E. coli', lim: [800, 2000]}, SE: {n: 'Sergipe', org: 'ADEMA', bac: 'coliformes termotolerantes', lim: [1000, 2500]},
  BA: {n: 'Bahía', org: 'INEMA', bac: 'E. coli', lim: [800, 2000]}, ES: {n: 'Espírito Santo', org: 'cada municipio', bac: 'coliformes termotolerantes', lim: [1000, 2500]},
  RJ: {n: 'Río de Janeiro', org: 'INEA', bac: 'enterococos', lim: [100, 400]}, RI: {n: 'Resto del estado de Río', org: 'INEA', bac: 'coliformes o enterococos', lim: null},
  SP: {n: 'San Pablo', org: 'CETESB', bac: 'enterococos', lim: [100, 400]}, PR: {n: 'Paraná', org: 'IAT', bac: 'E. coli', lim: [800, 2000]},
  SC: {n: 'Santa Catarina', org: 'IMA', bac: 'E. coli', lim: [800, 2000]}, RS: {n: 'Rio Grande do Sul', org: 'FEPAM', bac: 'E. coli', lim: [800, 2000]}};
/** Argentina: provincias, de norte a sur. No hay un boletín nacional; lim es el valor guía de CARU y de la provincia de Buenos Aires. */
export const PROVINCIA = {
  COR: {n: 'Corrientes', bac: 'enterococos', lim: [35, 35]}, ER: {n: 'Entre Ríos', bac: 'enterococos', lim: [35, 35]}, SFE: {n: 'Santa Fe', bac: 'E. coli', lim: null}, CBA: {n: 'Córdoba', bac: 'cianobacterias', lim: null},
  CABA: {n: 'Ciudad de Buenos Aires', bac: 'E. coli', lim: null}, BUE: {n: 'Provincia de Buenos Aires', bac: 'enterococos', lim: null}, NQN: {n: 'Neuquén', bac: 'E. coli', lim: null}, CHU: {n: 'Chubut', bac: 'enterococos', lim: null}};
export const LUGAR = {...ESTADO, ...PROVINCIA}, esAR = b => (b.norma ?? b) in PROVINCIA;
export const REGION = {rio: 'Río de Janeiro', buzios: 'Búzios', ...Object.fromEntries(Object.entries(ESTADO).filter(([k]) => k !== 'RJ').map(([k, e]) => [k, e.n])), ...Object.fromEntries(Object.entries(PROVINCIA).map(([k, e]) => [k, e.n]))};
export const GRUPO = {argentina: Object.keys(PROVINCIA), brasil: Object.keys(ESTADO), 'rio-uruguay': ['COR', 'ER'], patagonia: ['NQN', 'CHU'], 'buenos-aires': ['BUE', 'CABA'], NE: ['MA', 'CE', 'PB', 'PE', 'AL', 'SE', 'BA'], S: ['PR', 'SC', 'RS']};
export const ZONA = {sul: 'Zona Sul de Río', barra: 'Barra y Grumari', buzios: 'Búzios'};
export const FACTOR = {abierta: 1, semi: .7, reparada: .4, bahia: 1, sin: 1, río: 1, lago: 1};
export const EXPOSICION = {abierta: 'mar abierto', semi: 'semiabierta', reparada: 'reparada', bahia: 'dentro de la bahía', sin: 'mar abierto cercano', río: 'río', lago: 'lago'};

export const slug = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const hoyBrasil = (t = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Sao_Paulo'}).format(t);
export const dias = (a, b) => Math.round((Date.parse(a + 'T12:00Z') - Date.parse(b + 'T12:00Z')) / 864e5);
export const corta = s => `${+s.slice(8)}/${+s.slice(5, 7)}`;
export const cardinal = g => g == null ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(g / 45) % 8];
export const num = (x, n = 1) => x == null ? 's/d' : x.toFixed(n).replace('.', ',');
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
/** Cuándo se midió, para Argentina: Mar del Plata informa solo el mes. */
export const cuando = b => b.prohibido || b.origen === 'costa' ? '' : b.origen === 'mdp' ? `Dato de ${MES[+b.fecha.slice(5, 7) - 1]} de ${b.fecha.slice(0, 4)}. ` : `Dato del ${+b.fecha.slice(8)}/${+b.fecha.slice(5, 7)}/${b.fecha.slice(0, 4)}. `;
const larga = f => `${+f.slice(8, 10)}/${+f.slice(5, 7)}/${f.slice(0, 4)}`, FUENTE = {RJ: 'boletines', SP: 'sp', SC: 'sc'};
/** «29/12/2026 a las 14:16», de la hora de la corrida. */
export const momento = c => `${larga(c)} a las ${c.slice(11, 16)}`;
/** Hora de la última vez que se pudo leer la fuente del agua de una playa. Vacío si se carga a mano. */
export function leida(b, fuentes, corrida) {
  if (b.origen === 'pub' || b.origen === 'costa') return '';
  const k = esAR(b) ? 'argentina' : FUENTE[b.norma] ?? 'resto', F = fuentes?.[k];
  return F?.leido?.[k === 'argentina' ? b.origen : k === 'resto' ? b.norma : 'todo'] ?? (!F || F.ok ? corrida : F.ultimo_ok ?? '');
}
const cuandoLeida = (c, corrida) => (c.length > 10 ? momento(c) : larga(c)) + (c.slice(0, 16) < corrida.slice(0, 16) ? ' (después no se pudo volver a leer)' : '');
/** Dos fechas distintas: cuándo se buscaron los datos y de cuándo es el más nuevo que había. [[título, texto]] */
export function fechas(b, fuentes, corrida, hoy) {
  const n = dias(hoy, b.fecha), hace = n === 0 ? ', de hoy' : n > 0 ? `, hace ${n} ${n === 1 ? 'día' : 'días'}` : '', c = leida(b, fuentes, corrida), C = fuentes.clima, m = C?.leido?.todo ?? (C?.ok ? corrida : C?.ultimo_ok ?? '');
  const agua = b.prohibido ? [['Agua', 'baño prohibido, sin muestra']] : b.origen === 'costa' ? [['Agua', 'sin un análisis publicado']] : b.origen === 'pub' ? [['Agua', `dato cargado a mano, del ${larga(b.fecha)}${hace}`]]
    : [...(c ? [['Agua actualizada', cuandoLeida(c, corrida)]] : []), b.origen === 'mdp' ? ['Dato más nuevo', cuando(b).slice(8, -2)] : [b.puntos.every(p => p.ok == null) ? 'Último control' : 'Muestra más nueva', larga(b.fecha) + hace]];
  return [...agua, ['Mar y clima actualizados', m ? cuandoLeida(m, corrida) : 's/d']];
}
export const sinHistoria = b => b.prohibido || b.origen === 'costa' || (b.origen === 'pub' && !b.historial.length);
/** «Mar del Plata, Provincia de Buenos Aires» o «Ubatuba, SP». */
export const enTexto = b => esAR(b) ? (b.norma === 'CABA' || b.municipio === REGION[b.norma] ? REGION[b.norma] : `${b.municipio}, ${REGION[b.norma]}`) : `${b.municipio}, ${b.uf}`;
const entre = (x, a, b) => Math.min(b, Math.max(a, x)), frac = v => v.filter(x => x === 1).length / v.length;

const fuente = k => k === 'SP' ? 'CETESB' : k === 'SC' ? 'IMA' : `${ESTADO[k].org}, vía PraiaLimpa`, zonaDe = (k, m) => `${k.toLowerCase()}-${slug(m)}`;
/** Versión liviana para abrir el mapa: lo que hace falta para decidir. El resto va aparte y se suma con `sumar`. */
export function compactar(L, clima) {
  const sin = (o, ks) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([c]) => !ks.includes(c)))])), con = (o, ks) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(ks.filter(c => v[c]).map(c => [c, v[c]]))]));
  return {mapa: {clima: {dias: clima.dias, zonas: sin(clima.zonas, ['sol', 'uv']), mar: sin(clima.mar, ['marea', 'periodo'])}, playas: L.map(b => ({id: b.id, n: b.nombre, k: b.norma, m: b.municipio, f: b.fecha, v: b.verano ?? undefined, h: b.historial.slice(-6).map(e => e[1]), p: b.puntos.map(p => [+p.ll[0].toFixed(4), +p.ll[1].toFixed(4), p.ok]),
      a: esAR(b) ? [b.exposicion, b.origen, b.fuente, b.url, b.porque || undefined, b.bien, b.alertas.length ? b.alertas : undefined, b.prohibido, b.texto || undefined] : undefined, r: b.norma === 'RJ' ? {region: b.region, zona: b.zona, clima: b.clima, mar: b.mar, exposicion: b.exposicion, nordeste: b.nordeste, texto: b.texto, nota: b.nota} : undefined}))},
    detalle: {zonas: con(clima.zonas, ['sol', 'uv']), mar: con(clima.mar, ['marea', 'periodo']), puntos: Object.fromEntries(L.map(b => [b.id, b.puntos.map(p => [p.id, p.nombre])]))}};
}
export const expandir = ps => ps.map(x => { const z = zonaDe(x.k, x.m); return {id: x.id, nombre: x.n, uf: x.k === 'RI' ? 'RJ' : x.k, norma: x.k, region: x.k, municipio: x.m, zona: z, clima: z, mar: z, exposicion: 'sin', nordeste: false, verano: x.v ?? null, texto: '', nota: '', fecha: x.f, fuente: x.a ? '' : fuente(x.k), historial: x.h.map(v => ['', v]), puntos: x.p.map(([a, o, ok], i) => ({id: null, nombre: `Punto ${i + 1}`, ll: [a, o], ok})), ...x.r, ...(x.a && (([exposicion, origen, fuente, url, porque, bien, alertas, prohibido, texto]) => ({texto: texto ?? '', exposicion, origen, fuente, url, porque: porque ?? '', bien: bien ?? undefined, alertas: alertas ?? [], prohibido: prohibido ?? undefined}))(x.a))}; });
export function sumar(L, clima, dt) {
  for (const c of ['zonas', 'mar']) for (const [k, v] of Object.entries(dt[c])) if (clima[c][k]) Object.assign(clima[c][k], v);
  for (const b of L) dt.puntos[b.id]?.forEach(([id, nombre], i) => { if (b.puntos[i]) Object.assign(b.puntos[i], {id, nombre}); });
}

/** Junta las fuentes en una sola lista de playas con la misma forma. */
export function armar({playas, boletines, otros, resto = {}, argentina = {}}) {
  const a = playas.map(b => {
    const reg = b.zona === 'buzios' ? 'buzios' : 'rio', H = boletines[reg], u = H.at(-1);
    return {id: b.id, nombre: b.nombre, uf: 'RJ', norma: 'RJ', region: reg, municipio: reg === 'rio' ? 'Rio de Janeiro' : 'Armação dos Búzios', zona: b.zona, clima: b.clima, mar: b.mar,
      exposicion: b.exposicion, nordeste: !!b.nordeste, verano: b.verano_25_26 ?? null, texto: b.texto, nota: b.nota, fecha: u.fecha, fuente: 'INEA, vía PraiaLimpa',
      puntos: b.puntos.map((p, i) => ({nombre: p.nombre, ll: p.ll, ok: u.puntos[b.id][i], id: String(i)})),
      historial: H.slice(-12).map(e => [e.fecha, e.playas[b.id] ?? null])};
  });
  for (const [norma, d] of Object.entries({...otros, ...resto})) for (const b of d.playas) {
    const z = zonaDe(norma, b.municipio), uf = norma === 'RI' ? 'RJ' : norma;
    a.push({id: b.id, nombre: b.nombre, uf, norma, region: norma, municipio: b.municipio, zona: z, clima: z, mar: z, exposicion: 'sin', nordeste: false, verano: b.verano ?? null, texto: '', nota: '',
      fecha: b.puntos.reduce((m, p) => p.fecha > m ? p.fecha : m, ''), fuente: fuente(norma), puntos: b.puntos, historial: b.historial});
  }
  for (const [norma, d] of Object.entries(argentina)) for (const b of d.playas) {
    const z = zonaDe(norma, b.municipio);
    a.push({id: b.id, nombre: b.nombre, uf: norma, norma, region: norma, municipio: b.municipio, zona: z, clima: z, mar: z, exposicion: b.agua === 'mar' ? 'sin' : b.agua, nordeste: false, verano: null, texto: b.texto ?? '', nota: '',
      fecha: b.puntos[0].fecha, fuente: b.fuente, url: b.url, origen: b.origen, porque: b.porque ?? '', bien: b.bien, alertas: b.alertas ?? [], prohibido: b.prohibido, puntos: b.puntos, historial: b.historial});
  }
  return a;
}

/** Decide para una playa y un día del pronóstico (índice d). */
export function evaluar(b, clima, d, hoy = hoyBrasil()) {
  const c = clima.zonas[b.clima], M = b.exposicion === 'río' || b.exposicion === 'lago' ? null : clima.mar[b.mar], ok = b.puntos.map(p => p.ok), con = ok.filter(x => x != null), n = ok.length, si = ok.filter(x => x === 1).length, f = corta(b.fecha);
  const h = b.historial.slice(-6).map(e => e[1]).filter(x => typeof x === 'number'), r = h.length ? h.reduce((x, y) => x + y, 0) / h.length : 0, u = con.length ? frac(con) : 0;
  const ola = M?.olas?.[d] == null ? null : M.olas[d] * FACTOR[b.exposicion], raf = c?.rafagas[d], llueve = c ? Math.max(c.lluvia_mm[d], d ? c.lluvia_mm[d - 1] : c.lluvia_ayer) >= 5 : false;
  const AR = esAR(b), viento = !!(c && b.nordeste && raf >= 45 && c.viento_dir[d] <= 100), m = [];
  let v = 'si';
  if (AR && !si) { v = con.length ? 'no' : 'nd'; m.push(b.porque || `no hay una muestra vigente (la última es del ${f})`); if (v === 'nd' && b.origen === 'costa') m.push(...[llueve && 'lluvia: esperá 24 horas', ola > 1.5 && 'mar fuerte para nadar', raf >= 50 && 'mucho viento'].filter(Boolean)); }
  else if (!con.length) { v = 'nd'; m.push(`no hay una muestra vigente (la última es del ${f})`); }
  else if (!si) { v = 'no'; m.push(`impropia por ${ESTADO[b.norma].bac} en ${n > 1 ? `sus ${n} puntos` : 'su único punto'}, según el control del ${f}`); }
  else {
    if (u < 1) m.push(`agua apta en ${si} de sus ${n} puntos`);
    if (AR) m.push(...b.alertas);
    else if (h.length > 2 && r < .7) m.push('en los últimos boletines cambió seguido');
    if (b.verano != null && b.verano < 60) m.push('el verano pasado dio casi siempre impropia');
    if (llueve) m.push('lluvia: esperá 24 horas');
    if (ola > 1.5) m.push('mar fuerte para nadar');
    if (dias(hoy, b.fecha) > 21) m.push('la medición tiene más de 3 semanas');
    if (m.length) { v = 'ojo'; if (AR && b.bien) m.unshift(b.bien); }
    else m.push(AR ? b.bien ?? 'el promedio de sus últimas muestras está dentro del valor guía' : viento ? 'agua apta, pero con mucho viento' : h.length > 2 ? 'agua apta y con buen historial' : 'agua apta en el último control');
  }
  // Donde no hay dato del verano pasado, sus 10 puntos pasan al historial
  const agua = u * 35 + (b.verano == null ? r * 25 : r * 15 + b.verano / 10), mar = ola == null ? .5 : entre(1 - (ola - .6) / 1.4, 0, 1);
  const cli = c ? entre(1 - c.lluvia_prob[d] / 250 - Math.max(0, c.sensacion[d] - 36) * .04 - (viento ? .35 : raf > 50 ? .1 : 0), 0, 1) : .5;
  return {v, motivos: m, puntaje: v === 'si' || v === 'ojo' ? Math.round(agua + mar * 20 + cli * 20) : null, ola, viento, aptos: si, medidos: n,
    dia: c && {tmax: c.tmax[d], sensacion: c.sensacion[d], lluvia_prob: c.lluvia_prob[d], lluvia_mm: c.lluvia_mm[d], uv: c.uv?.[d], rafagas: raf, viento_dir: c.viento_dir[d], sol: c.sol?.[d]},
    agua: M?.agua?.[d] ?? null, periodo: M?.periodo?.[d] ?? null, marea: M?.marea?.[d] ?? []};
}
export const ordenar = (x, y) => ORDEN[x.e.v] - ORDEN[y.e.v] || (y.e.puntaje ?? 0) - (x.e.puntaje ?? 0) || x.b.nombre.localeCompare(y.b.nombre);

export const ruta = b => `/playas/${b.id.replace(/^s[pc]-/, '')}/`;
/** Ciudad de una playa: nombre de su página y de su archivo de historial. */
export const lugarId = b => b.region === 'rio' ? 'rio-de-janeiro' : b.region === 'buzios' ? 'buzios' : slug(b.municipio) + (['SP', 'SC'].includes(b.norma) ? '' : `-${b.uf.toLowerCase()}`);
export const lugares = L => {
  const m = new Map();
  for (const b of L) { const k = lugarId(b); if (!m.has(k)) m.set(k, {id: k, nombre: b.region === 'rio' ? 'Río de Janeiro' : b.region === 'buzios' ? 'Búzios' : b.municipio, uf: b.uf, norma: b.norma, playas: []}); m.get(k).playas.push(b); }
  return [...m.values()];
};

/** Busca por texto, sin acentos ni «praia de». */
const limpio = s => slug(s).replace(/^(praia|playa|praias|playas)-(d[aeo]s?-)?/, '');
export function buscar(L, texto) {
  const q = limpio(texto); if (!q) return [];
  const p = b => { const n = limpio(b.nombre); return n === q ? 3 : n.startsWith(q) || q.startsWith(n + '-') ? 2 : n.includes(q) ? 1 : 0; };
  const r = L.map(b => [p(b), b]).filter(x => x[0]), mx = Math.max(0, ...r.map(x => x[0]));
  return r.filter(x => x[0] === mx).map(x => x[1]);
}
const ALIAS = {...Object.fromEntries(Object.entries(PROVINCIA).filter(([k]) => k !== 'BUE').map(([k, e]) => [slug(e.n), k])), 'provincia-de-buenos-aires': 'BUE', 'capital-federal': 'CABA', 'costa-bonaerense': 'costa-atlantica', gesell: 'villa-gesell', 'la-costa': 'partido-de-la-costa', miramar: 'general-alvarado', brazil: 'brasil', ...Object.fromEntries(Object.entries(ESTADO).filter(([k]) => !['RJ', 'RI'].includes(k)).flatMap(([k, e]) => [[k.toLowerCase(), k], [slug(e.n), k]])), nordeste: 'NE', northeast: 'NE', norte: 'NE', sur: 'S', south: 'S', 'estado-de-rio': 'RI', recife: 'recife', noronha: 'fernando-de-noronha', rj: 'rio', rio: 'rio', 'rio-de-janeiro': 'rio', 'armacao-dos-buzios': 'buzios', sp: 'SP', 'sao-paulo': 'SP', 'san-pablo': 'SP', sc: 'SC', 'santa-catarina': 'SC', santa: 'SC', floripa: 'florianopolis', camboriu: 'balneario-camboriu', 'balneario': 'balneario-camboriu', 'zona-sul': 'sul', 'zona-sul-de-rio': 'sul', barra: 'barra', 'barra-y-grumari': 'barra'};
export function enLugar(L, texto) {
  const s = slug(texto); if (!s || ['todo', 'todas'].includes(s)) return L;
  const k = ALIAS[s] ?? s, t = L.filter(b => (k === 'costa-atlantica' && b.norma === 'BUE' && b.exposicion === 'sin') || GRUPO[k]?.includes(b.norma) || b.region === k || b.region === k.toUpperCase() || b.zona === k || slug(b.municipio) === k);
  return t.length ? t : L.filter(b => k.length > 3 && slug(b.municipio).includes(k));
}
