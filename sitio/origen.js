// De dónde sale cada número. Lo usan la ficha del mapa y la página /fuentes/: si cambia una fuente, se cambia acá.
import {ESTADO, esAR, EXPOSICION, FACTOR, cardinal, num, corta} from './criterio.js?v=81d2c47d';
import {BACTERIA, LIMITES, mil} from './historial.js?v=81d2c47d';

export const TIPO = {of: 'Dato oficial', mo: 'Modelo', cu: 'Cuenta nuestra', fa: 'Falta', pr: 'Prensa'};
const a = (u, t) => `<a href="${u}">${t}</a>`, u1 = (x, u, n = 1) => x == null ? 's/d' : `${num(x, n)}${u}`;
const OM = a('https://open-meteo.com/en/docs', 'Open-Meteo'), OMM = a('https://open-meteo.com/en/docs/marine-weather-api', 'Open-Meteo, modelo de mar');
export const ZONA_CLIMA = b => esAR(b) ? b.municipio : b.region === 'rio' ? 'la Zona Sul o de Barra, según la playa' : `la costa de ${b.region === 'buzios' ? 'Búzios' : b.municipio}`;

const CALIF = {
  RJ: `La pone el INEA. La leemos de ${a('https://praialimpa.net/rio-de-janeiro/', 'PraiaLimpa')}, que republica sus boletines, porque la web del INEA no nos responde.`,
  SP: `La pone CETESB. La leemos de los datos de su ${a('https://cetesb.sp.gov.br/praias/', 'mapa de playas')}.`,
  SC: `La pone el IMA. La leemos de su ${a('https://balneabilidade.ima.sc.gov.br/', 'mapa de balneabilidad')}.`};
const VALOR = {
  RJ: 'No lo tenemos: los boletines que leemos traen solo la calificación.',
  SP: `Enterococos medidos por CETESB, de sus ${a('https://www.cetesb.sp.gov.br/cetesb/qualidade_ambiental/agua/praias_litoraneas/resultados_microbiologicos', 'planillas de resultados')}, desde enero de 2025.`,
  SC: `E. coli medida por el IMA, de su ${a('https://balneabilidade.ima.sc.gov.br/', 'consulta de muestras')}, desde enero de 2025.`};
const PASADO = {
  RJ: 'Los boletines del INEA que fuimos guardando desde noviembre de 2026.',
  SP: `La ${a('https://sistemasinter.cetesb.sp.gov.br/praias/qualipraias-web.html', 'tabla semanal')} de CETESB, desde enero de 2026.`,
  SC: 'La misma consulta del IMA, muestra por muestra.'};
const VERANO = {
  RJ: `Parte de los controles que dieron apta en ese verano, según ${a('https://praiashoje.com.br/relatorios', 'PraiasHoje')}.`,
  SP: 'Parte de las calificaciones aptas entre el 21/12/2025 y el 20/3/2026, sobre las que guardamos de CETESB.',
  SC: 'Parte de las calificaciones aptas entre el 21/12/2025 y el 20/3/2026, sobre las que guardamos del IMA.'};

// Los números de las descripciones de Río que no salen de nuestros datos
const PRENSA = `Los porcentajes de Ipanema y Leblon en 2026 son datos del INEA publicados por ${a('https://correiodobrasil.com.br/a/qualidade-praias-cariocas-piorado-constata-inea', 'Correio do Brasil')}. Las categorías “mala” y “pésima” son del relevamiento anual de la Folha, según ${a('https://diariodorio.com/meio-ambiente/2026/12/21/qualidade-da-agua-piora-em-todos-os-pontos-de-ipanema-leblon-e-flamengo-na-chegada-do-verao.html', 'Diário do Rio')}.`;

/** Agua, por estado: [nombre, tipo, texto]. nota: descripción de la playa, para no citar la prensa donde no se usa. */
export const agua = (uf, nota) => [
  ['Apto o impropio, y su fecha', 'of', CALIF[uf] ?? `La pone ${ESTADO[uf].org === 'cada municipio' ? 'cada municipio' : `el organismo del estado (${ESTADO[uf].org})`}. La leemos de ${a('https://praialimpa.net/', 'PraiaLimpa')}, que republica los boletines.`],
  ['Valor cada 100 ml', VALOR[uf] && uf !== 'RJ' ? 'of' : 'fa', VALOR[uf] ?? VALOR.RJ],
  ['Calificaciones anteriores', 'of', PASADO[uf] ?? 'Los boletines que fuimos guardando desde el 28 de diciembre de 2026.'],
  ...(uf === 'SC' ? [['Lluvia de cada muestra', 'of', 'La anota el IMA al tomar la muestra. No es el pronóstico.']] : []),
  ...(!['SP', 'SC'].includes(uf) ? [] : [['Por qué está apta o impropia, y cuentas de 12 meses', 'cu', `Contamos las muestras guardadas que pasan de ${mil(LIMITES[uf][0])} ${BACTERIA[uf]}, el límite de la norma.`]]),
  ...(VERANO[uf] ? [['Verano 2025/26', 'cu', VERANO[uf]]] : []),
  ...(uf === 'RJ' && (nota == null || /En 2026|Folha/.test(nota)) ? [['Datos de la descripción', 'pr', PRENSA]] : [])];

/** Agua en Argentina: cada organismo publica a su manera. o: caru, mdp, pub o costa. */
export const aguaAR = (o, u, f) => o === 'caru' ? [
  ['Enterococos, E. coli y cianobacterias', 'of', `Los mide la Comisión Administradora del Río Uruguay. Los leemos de sus ${a('https://caru.org.uy/nuevositio/vigilancia-de-playas/', 'informes de vigilancia de playas')}, en PDF.`],
  ['Si está dentro del valor guía', 'cu', 'CARU no publica un “apto”. Calculamos la media geométrica de las últimas 5 muestras, de hasta 150 días atrás, y la comparamos con 35 enterococos y 200 E. coli cada 100 ml. Con cianobacterias en alerta 2 la damos por no apta, como recomienda CARU.'],
  ['Ubicación', 'of', 'El mapa que publica CARU en la misma página. La de Isla del Puerto es aproximada.']] : o === 'mdp' ? [
  ['Calidad de la playa, y su mes', 'of', `La publica Obras Sanitarias de Mar del Plata en su ${a('https://www.osmgp.gov.ar/osse/banabilidad/', 'mapa de bañabilidad')}.`],
  ['Valor cada 100 ml', 'fa', 'No está publicado, y tampoco la fecha de cada muestra. Obras Sanitarias dice que controla cada 15 días de diciembre a marzo.'],
  ['Ubicación', 'of', 'La del mismo mapa.']] : o === 'costa' ? [
  ['Análisis de bacterias', 'fa', `No encontramos uno publicado para esta playa.${u ? ` Lo que contamos sale de: ${a(u, f)}.` : ''}`],
  ['Cianobacterias en el Río de la Plata', 'of', `${a('https://www.gba.gob.ar/cianobacterias', 'Cianosemáforo')} de la Provincia de Buenos Aires, semanal. No mide bacterias de cloaca.`],
  ['Ubicación', 'cu', `El punto de la costa más cercano a la localidad, según ${a('https://www.openstreetmap.org/copyright', 'OpenStreetMap')}, o la del Cianosemáforo.`]] : [
  ['Estado del agua', 'pr', `Salió en un comunicado o en la prensa: ${a(u, f)}. Lo cargamos a mano y vence a los 60 días, salvo que sea una prohibición.`],
  ['Ubicación', 'cu', 'Aproximada, puesta a mano.']];

/** Mar y clima: [nombre, valor de hoy, tipo, texto]. b y e: playa y su evaluación. */
export const dia = (b, e) => { const c = e.dia, f = FACTOR[b.exposicion], mar = b.exposicion !== 'río' && b.exposicion !== 'lago'; return [...(!mar ? [] : [
  ['Olas', u1(e.ola, ' m'), f === 1 ? 'mo' : 'cu', `Altura máxima del día en el mar cercano, de ${OMM}.${f === 1 ? '' : ` La multiplicamos por ${num(f)} porque la playa es ${EXPOSICION[b.exposicion]}: ese descuento es una estimación nuestra.`}`],
  ['Período de ola', u1(e.periodo, ' s', 0), 'mo', `Segundos entre una ola y la siguiente, el máximo del día. ${OMM}.`],
  ['Temperatura del agua', u1(e.agua, ' °C'), 'mo', `Promedio del día en la superficie del mar cercano. ${OMM}. No es un termómetro en la playa.`],
  ['Marea', e.marea.length ? e.marea.map(m => `${m[1]} ${m[0]}`).join(', ') : 's/d', 'cu', `Buscamos las subidas y bajadas en el nivel del mar hora por hora de ${OMM}. Sirve como guía, no para navegar.`]]),
  ['Ráfagas', c ? `${num(c.rafagas, 0)} km/h ${cardinal(c.viento_dir)}` : 's/d', 'mo', `La ráfaga más fuerte del día y la dirección que domina. ${OM}.`],
  ['Sensación', u1(c?.sensacion, ' °C', 0), 'mo', `La máxima del día: junta temperatura, humedad, viento y sol. ${OM}.`],
  ['Lluvia', c ? `${c.lluvia_prob}%` : 's/d', 'mo', `La probabilidad más alta del día. Para la alerta usamos los milímetros: desde 5 mm ese día o el anterior. ${OM}.`],
  ['Índice UV', num(c?.uv, 0), 'mo', `El máximo del día. ${OM}.`],
  ['Amanece y atardece', c?.sol ? `${c.sol[0]} y ${c.sol[1]}` : 's/d', 'mo', `Cálculo astronómico de ${OM}, en hora de Brasil y Argentina.`]]; };

export const decision = e => [
  ['Veredicto y color', '', 'cu', 'Reglas propias sobre el agua, la lluvia, las olas y la antigüedad de la muestra.'],
  ['Puntaje', e.puntaje == null ? 'no aplica' : `${e.puntaje} de 100`, 'cu', `60 puntos salen del agua y 40 del mar y el clima. ${a('/metodo/', 'Ver la fórmula')}.`]];

/** Lista para la ficha de una playa en el mapa. */
export const lista = (b, e) => `<ul class="or">${[...(esAR(b) ? aguaAR(b.origen, b.url, b.fuente) : agua(b.norma, b.nota ?? '')).map(([n, t, x]) => [n, n.startsWith('Apto') ? corta(b.fecha) : '', t, x]), ...dia(b, e), ...decision(e)].map(([n, v, t, x]) => `<li><b>${n}${v ? `: ${v}` : ''}</b> <i class="${t}">${TIPO[t]}</i><br>${x}</li>`).join('')}</ul><p>El pronóstico es para un punto de ${ZONA_CLIMA(b)}, no para cada playa. <a href="/fuentes/">Todas las fuentes</a>.</p>`;
