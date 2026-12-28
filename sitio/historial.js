// Historial de muestras: por qué una playa está como está, gráfico y tabla. Lo usan el mapa, las páginas y el MCP.
// Muestra: [fecha, calificación (1 apto, 0 impropio, 0.5 parcial, null), valor cada 100 ml (número, "<10", ">24196" o null), lluvia 0-3, E. coli, algas 0-2]. Las dos últimas, solo en el río Uruguay.
import {ESTADO, LUGAR, esAR} from './criterio.js?v=2a3d20bf';
export const LIMITES = Object.fromEntries(Object.entries(LUGAR).map(([k, e]) => [k, e.lim]));
export const BACTERIA = Object.fromEntries(Object.entries(LUGAR).map(([k, e]) => [k, e.bac]));
const LLUVIA = ['sin lluvia', 'débil', 'moderada', 'intensa'];
export const crudo = v => v == null ? null : +String(v).replace(/[<>]/, '');
export const mil = v => v == null ? 's/d' : String(v).replace(/\d+/, n => n.length > 3 ? n.replace(/\B(?=(\d{3})+$)/g, '.') : n);
const f1 = s => `${+s.slice(8)}/${+s.slice(5, 7)}`, f2 = s => `${f1(s)}/${s.slice(2, 4)}`, ent = s => String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const nivelValor = (v, [a, b]) => v == null ? 'nd' : crudo(v) > b ? 'no' : crudo(v) > a ? 'ojo' : 'si';
const califica = c => c === 1 ? ['si', 'apto'] : c === 0 ? ['no', 'impropio'] : c === .5 ? ['ojo', 'en parte'] : ['nd', 'no informada'];

/** Explica la calificación con los valores. Vacío si no hay valores o si la regla no alcanza para explicarla. */
export function porque(m, uf) {
  const L = LIMITES[uf], v = m.filter(x => x[2] != null).slice(-5), u = v.at(-1), ok = m.at(-1)?.[1];
  if (v.length < 5 || !u || esAR(uf)) return ''; // en Argentina la explicación viene con la playa
  const mal = v.filter(x => crudo(x[2]) > L[0]), lista = mal.map(x => `${mil(x[2])} el ${f1(x[0])}`), y = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0];
  const regla = crudo(u[2]) > L[1] || mal.length >= 2 ? 0 : 1;
  if (ok != null && ok !== regla) return '';
  if (crudo(u[2]) > L[1]) return `Impropio porque la última muestra dio ${mil(u[2])}, más del tope de ${mil(L[1])}.`;
  if (mal.length >= 2) return `Impropio porque ${mal.length} de las últimas 5 muestras pasaron de ${mil(L[0])}: ${y}.${crudo(u[2]) <= L[0] ? ` La última dio bien (${mil(u[2])}), pero la regla mira las cinco.` : ''}`;
  return mal.length ? `Apto: solo 1 de las últimas 5 muestras pasó de ${mil(L[0])} (${y}). Con dos sería impropio.` : `Apto: ninguna de las últimas 5 muestras pasó de ${mil(L[0])}. La última dio ${mil(u[2])}.`;
}

/** Cuentas de los últimos 365 días. series: listas de muestras de uno o más puntos. */
export function anual(series, uf, hoy) {
  const desde = new Date(Date.parse(hoy + 'T12:00Z') - 365 * 864e5).toISOString().slice(0, 10), v = series.flat().filter(x => x[2] != null && x[0] >= desde);
  if (v.length < 10) return null;
  const max = v.reduce((a, x) => crudo(x[2]) > crudo(a[2]) ? x : a);
  return {n: v.length, sobre: v.filter(x => crudo(x[2]) > LIMITES[uf][0]).length, max: [max[0], max[2]]};
}
export const textoAnual = (a, uf) => !a ? '' : a.sobre ? `En los últimos 12 meses, ${a.sobre} de ${a.n} muestras ${a.sobre === 1 ? 'pasó' : 'pasaron'} de ${mil(LIMITES[uf][0])} ${BACTERIA[uf]} cada 100 ml. La peor dio ${mil(a.max[1])}, el ${f2(a.max[0])}.` : `En los últimos 12 meses, ninguna de las ${a.n} muestras pasó de ${mil(LIMITES[uf][0])} ${BACTERIA[uf]} cada 100 ml. La más alta dio ${mil(a.max[1])}.`;

/** Barras en escala logarítmica con los límites de la norma; abajo, la calificación oficial de cada fecha. */
export function grafico(m, uf, n = 30) {
  const v = m.slice(-n), L = LIMITES[uf], hay = v.some(x => x[2] != null), A = 360, x0 = 4, base = 118, alto = 96, w = (A - x0 - 34) / Math.max(v.length, 12);
  if (!v.length) return '';
  const lg = x => Math.log10(Math.max(x, 1) + 1), top = Math.max(lg(L?.[1] ?? 1) * 1.12, ...v.map(x => lg(crudo(x[2]) ?? 0))), y = x => base - lg(x) / top * alto;
  const barras = v.map((x, i) => { const X = x0 + i * w, [c, t] = califica(x[1]), H = hay ? (x[2] == null ? 0 : Math.max(2, base - y(crudo(x[2])))) : 40;
    return `<g class="${hay ? nivelValor(x[2], L) : c}"><title>${f2(x[0])}: ${x[2] != null ? `${ent(mil(x[2]))}, ` : ''}${t}</title><rect x="${X.toFixed(1)}" y="${(base - H).toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${H.toFixed(1)}" rx="1.5"/></g><rect class="${c}" x="${X.toFixed(1)}" y="122" width="${(w - 2).toFixed(1)}" height="5" rx="1.5"/>`; }).join('');
  const lim = hay ? [...new Set(L)].map(x => `<line x1="0" x2="${A - 32}" y1="${y(x).toFixed(1)}" y2="${y(x).toFixed(1)}"/><text x="${A - 28}" y="${(y(x) + 4).toFixed(1)}">${mil(x)}</text>`).join('') : '';
  const fin = x0 + v.length * w - 2, fechas = `<text x="${x0}" y="142">${f2(v[0][0])}</text>${v.length > 1 ? `<text x="${Math.max(fin, 110).toFixed(1)}" y="142" text-anchor="end">${f2(v.at(-1)[0])}</text>` : ''}`;
  return `<svg class="gh" viewBox="0 ${hay ? 0 : 74} ${A} ${hay ? 146 : 72}" role="img" aria-label="${hay ? `Valores de ${BACTERIA[uf]} de las últimas ${v.length} muestras` : `Calificación de los últimos ${v.length} controles`}">${lim}${barras}${fechas}</svg>`;
}

export function tabla(m, uf, n = 10) {
  const v = m.slice(-n).reverse(), ec = m.some(x => x[4] != null), al = m.some(x => x[5]), nom = ec ? {apto: 'dentro', impropio: 'lo pasa'} : {}, hay = m.some(x => x[2] != null), ll = m.some(x => x[3] != null);
  return `<table class="th"><thead><tr><th>Fecha</th>${hay ? `<th>${ec ? 'Enterococos' : 'Valor'}</th>` : ''}${ec ? '<th>E. coli</th>' : ''}<th>${ec ? 'Valor guía' : 'Calificación'}</th>${al ? '<th>Algas</th>' : ''}${ll ? '<th>Lluvia</th>' : ''}</tr></thead><tbody>${v.map(x => { const [c, t] = califica(x[1]); return `<tr><td>${f2(x[0])}</td>${hay ? `<td class="${nivelValor(x[2], LIMITES[uf])}"><b>${ent(mil(x[2]))}</b></td>` : ''}${ec ? `<td class="${nivelValor(x[4], [200, 200])}"><b>${ent(mil(x[4]))}</b></td>` : ''}<td class="${c}"><b>${ec && x[1] == null ? 'sin muestra' : nom[t] ?? t}</b></td>${al ? `<td>${['sin alerta', 'alerta 1', 'alerta 2'][x[5]] ?? 's/d'}</td>` : ''}${ll ? `<td>${LLUVIA[x[3]] ?? 's/d'}</td>` : ''}</tr>`; }).join('')}</tbody></table>`;
}
export const NOTA = {...Object.fromEntries(Object.entries(ESTADO).map(([k, e]) => [k, `Leemos la calificación en PraiaLimpa, que republica los boletines (${e.org}), sin el valor medido. Este historial empieza en diciembre de 2026 y crece con cada boletín.`])), RJ: 'Los boletines que leemos del INEA traen solo la calificación, sin el valor medido. Este historial empieza en noviembre de 2026 y crece con cada boletín.', SP: 'Enterococos cada 100 ml (CETESB). Desde enero de 2025; la calificación semanal, desde enero de 2026.', SC: 'E. coli cada 100 ml (IMA), desde enero de 2025. En temporada se mide por semana; el resto del año, menos.'};
const NOTA_AR = {
  caru: 'Enterococos y E. coli cada 100 ml, de los informes de CARU desde enero de 2026. Los valores guía son 35 y 200. CARU publica los números: la comparación con el valor guía es nuestra.',
  mdp: 'Obras Sanitarias publica una categoría por playa, sin el valor ni la fecha de la muestra: usamos el mes de su última actualización. Este historial empieza en diciembre de 2026.',
  pub: 'El dato salió en un comunicado o en la prensa, no en un boletín. Lo cargamos a mano, con su fuente.'};
export const nota = b => esAR(b) ? NOTA_AR[b.origen] : NOTA[b.norma];
