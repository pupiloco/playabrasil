// Arma lo que leen los buscadores, los LLMs y el MCP a partir de sitio/datos: API, páginas, Markdown, llms.txt y sitemap.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {compactar, slug, GRUPO, BASE, VEREDICTO, REGION, ZONA, EXPOSICION, armar, evaluar, ordenar, lugares, hoyBrasil, corta, num, cardinal, ruta, lugarId, ESTADO, PROVINCIA, esAR, cuando, fechas, momento, sinHistoria} from '../sitio/criterio.js';
import {anual, textoAnual, porque, grafico, tabla, LIMITES, BACTERIA, nota, crudo, mil} from '../sitio/historial.js';
import {TIPO, aguaAR, agua as oAgua, dia as oDia, decision} from '../sitio/origen.js';
import {preguntas, PUBLICADO, REVISADO} from './preguntas.mjs';
import * as PT from './portugues.mjs';

const S = new URL('../sitio/', import.meta.url), leer = f => JSON.parse(fs.readFileSync(new URL(`datos/${f}.json`, S), 'utf8'));
const CFG = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8'));
const poner = (f, t) => { const u = new URL(f, S); fs.mkdirSync(path.dirname(u.pathname), {recursive: true}); fs.writeFileSync(u, t); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Versión de estilos y scripts en su dirección: sin esto, quien ya entró ve archivos viejos hasta 4 horas (caché de Cloudflare)
const sinV = t => t.replace(/(\.(?:js|css))\?v=\w+/g, '$1'), RECURSOS = ['app.js', 'criterio.js', 'historial.js', 'origen.js', 'pwa.js', 'pagina.css'], texto = f => sinV(fs.readFileSync(new URL(f, S), 'utf8'));
const V = createHash('sha256').update(RECURSOS.map(texto).join('\n')).digest('hex').slice(0, 8), conV = t => sinV(t).replace(/(["'](?:\.?\/)(?:app|criterio|historial|origen|pwa|estilo|pagina)\.(?:js|css))(?=["'])/g, `$1?v=${V}`);
for (const f of ['app.js', 'origen.js', 'historial.js']) poner(f, conV(texto(f)));

const clima = leer('clima'), estado = leer('estado'), L = armar({playas: leer('playas'), boletines: leer('boletines'), otros: leer('otros'), resto: CFG.resto && fs.existsSync(new URL('datos/resto.json', S)) ? leer('resto') : {}, argentina: CFG.argentina && fs.existsSync(new URL('datos/argentina.json', S)) ? leer('argentina') : {}});
const LB = L.filter(b => !esAR(b)), LA = L.filter(b => esAR(b));
// Historial: cada playa lleva las últimas 5 muestras de cada punto y las cuentas del último año
const HIST = {}, hist = b => (HIST[lugarId(b)] ??= (() => { try { return leer(`historial/${lugarId(b)}`).playas; } catch { return {}; } })())[b.id] ?? {};
const serie = (b, p) => hist(b)[p.id]?.m ?? [];
for (const b of L) { for (const p of b.puntos) p.ult = serie(b, p).slice(-5); b.anual = anual(b.puntos.map(p => serie(b, p)), b.norma, process.env.HOY ?? hoyBrasil()); }
const D0 = clima.dias, hoy = process.env.HOY ?? hoyBrasil(), i0 = Math.max(0, D0.indexOf(hoy)), fecha = D0[i0], LG = lugares(L), GB = LG.filter(l => !esAR(l)), GA = LG.filter(l => esAR(l));
const E = new Map(L.map(b => [b.id, D0.map((_, i) => evaluar(b, clima, i, hoy))])), de = b => E.get(b.id)[i0];
const DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], dn = s => DN[new Date(s + 'T12:00Z').getUTCDay()], larga = s => `${+s.slice(8)}/${+s.slice(5, 7)}/${s.slice(0, 4)}`;
const hora = estado.corrida.slice(11, 16), tope = b => b.region === 'rio' ? 'Río de Janeiro' : b.municipio, estadoP = o => o === 1 ? 'apto' : o === 0 ? 'impropio' : 'sin muestra vigente', kl = o => o === 1 ? 'si' : o === 0 ? 'no' : 'nd';
const urlLugar = l => `/lugares/${l.id}/`, porId = new Map(L.map(b => [b.id, b]));

// ---- datos del mapa y app instalable ----
const liviano = compactar(L, clima); poner('datos/mapa.json', JSON.stringify({corrida: estado.corrida, fuentes: estado.fuentes, ...liviano.mapa})); poner('datos/detalle.json', JSON.stringify(liviano.detalle));
const propios = [...RECURSOS.map(f => `/${f}?v=${V}`), ...['vendor', 'letras'].flatMap(d => fs.readdirSync(new URL(`${d}/`, S)).filter(f => !/\.(css|txt)$/.test(f)).map(f => `/${d}/${f}`)), '/favicon.svg'];
const SW = fs.readFileSync(new URL('sw.js', import.meta.url), 'utf8').replace(/^\/\/ Lo arma.*\n/, '// Generado: editar scripts/sw.js\n').replace('__ARCHIVOS__', JSON.stringify(propios)); poner('sw.js', SW.replace('__V__', createHash('sha256').update(SW + V).digest('hex').slice(0, 8)));
const ICONOS = {Mapa: '<path d="M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500L9 4zM9 4v13.500M15 6.500V20"/>', Playas: '<circle cx="12" cy="8" r="4"/><path d="M3 16c3-2.500 6 2.500 9 0s6 2.500 9 0M3 20.500c3-2.500 6 2.500 9 0s6 2.500 9 0"/>', Preguntas: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.100.9-1.100 1.700M12 16.800v.1"/>', Fuentes: '<ellipse cx="12" cy="6" rx="7.500" ry="2.800"/><path d="M4.500 6v12c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6M4.500 12c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800"/>'};
const barraPT = (url, otra) => `<nav class="bar" style="grid-template-columns:repeat(3,1fr)" aria-label="Seções">${[['Mapa', '/', 'Mapa'], ['Praias', '/pt/', 'Playas'], ['Español', otra, 'Preguntas']].map(([n, u, i]) => `<a href="${u}"${u === '/pt/' ? ' aria-current="page"' : ''}${n === 'Praias' ? '' : ' hreflang="es"'}><svg aria-hidden="true" viewBox="0 0 24 24">${ICONOS[i]}</svg>${n}</a>`).join('')}</nav>`;
const barra = url => `<nav class="bar" aria-label="Secciones">${Object.entries({Mapa: '/', Playas: '/playas/', Preguntas: '/preguntas/', Fuentes: '/fuentes/'}).map(([n, u]) => `<a href="${u}"${(u === '/' ? url === '/' : url.startsWith(u) || (n === 'Playas' && url.startsWith('/lugares/'))) ? ' aria-current="page"' : ''}><svg aria-hidden="true" viewBox="0 0 24 24">${ICONOS[n]}</svg>${n}</a>`).join('')}</nav>`;

// ---- API ----
poner('api/v1/datos.json', JSON.stringify({corrida: estado.corrida, fuentes: estado.fuentes, clima, playas: L}));
const ficha = (b, e) => ({id: b.id, playa: b.nombre, municipio: b.municipio, estado: b.uf, pais: esAR(b) ? 'AR' : 'BR', lat: b.puntos[0].ll[0], lon: b.puntos[0].ll[1], veredicto: {si: 'apta', ojo: 'con_cuidado', no: 'no_apta', nd: 'sin_dato'}[e.v], motivos: e.motivos, puntaje: e.puntaje, fecha_muestra: b.fecha, fuente_agua: b.fuente, ...(b.url && {fuente_url: b.url}), puntos_aptos: e.aptos, puntos_medidos: e.medidos, muestras_12_meses: b.anual?.n ?? null, sobre_el_limite_12_meses: b.anual?.sobre ?? null,
  ultima_muestra: b.puntos.map(p => { const m = p.ult.at(-1); return {punto: p.nombre, fecha: m?.[0] ?? null, valor: m?.[2] ?? null}; }), unidad_valor: `${BACTERIA[b.norma]} cada 100 ml`, ...(b.origen === 'caru' && {e_coli: b.puntos[0].ult.at(-1)?.[4] ?? null}),
 
  olas_m: e.ola == null ? null : +e.ola.toFixed(1), agua_c: e.agua, sensacion_c: e.dia?.sensacion ?? null, lluvia_prob_pct: e.dia?.lluvia_prob ?? null, rafagas_kmh: e.dia?.rafagas ?? null, uv: e.dia?.uv ?? null, url: BASE + ruta(b)});
poner('api/v1/estado.json', JSON.stringify({fecha, actualizado: estado.corrida, licencia: 'Citar INEA vía PraiaLimpa, CETESB, IMA, CARU, Obras Sanitarias de Mar del Plata y Open-Meteo (CC BY 4.0)', documentacion: BASE + '/conectar/', playas: L.map(b => ficha(b, de(b)))}, null, 1));

// ---- plantilla ----
const meta = CFG.google_site_verification ? `<meta name="google-site-verification" content="${esc(CFG.google_site_verification)}">` : '';
const pagina = ({url, titulo, desc, h1, cuerpo, md, ld = [], migas = [], mod, tipo = 'website', lang = 'es', otra}) => {
  const pt = lang === 'pt-BR', alt = !otra ? '' : [['es', pt ? otra : url], ['pt-BR', pt ? url : otra], ['x-default', pt ? otra : url]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${BASE}${u}">`).join('');
  if (titulo.length > 65 || desc.length > 165) console.warn(`Largo: ${url} título ${titulo.length}, descripción ${desc.length}`);
  const bc = {'@type': 'BreadcrumbList', itemListElement: [pt ? ['Praias do Brasil', '/pt/'] : ['Playa Brasil', '/'], ...migas].map(([n, u], i) => ({'@type': 'ListItem', position: i + 1, name: n, item: BASE + u}))};
  poner(`.${url}index.html`, `<!DOCTYPE html>
<html lang="${lang}" data-corrida="${estado.corrida}"><head><meta charset="utf-8"><title>${esc(titulo)}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${BASE}${url}">${alt}${md ? `<link rel="alternate" type="text/markdown" href="${BASE}${md}">` : ''}
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${url}"><meta property="og:image" content="${BASE}/og.png"><meta property="og:type" content="${tipo}"><meta property="og:locale" content="${pt ? 'pt_BR' : 'es_AR'}"><meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large"><meta property="og:site_name" content="Playa Brasil"><meta name="twitter:card" content="summary_large_image">${meta}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#0a4a5e"><link rel="stylesheet" href="/pagina.css?v=${V}"><script type="module" src="/pwa.js?v=${V}"></script>
<script type="application/ld+json">${JSON.stringify({'@context': 'https://schema.org', '@graph': [...ld, bc]}).replace(/</g, '\\u003c')}</script></head><body>
<header><div class="w"><a class="marca" href="/"><svg aria-hidden="true" viewBox="0 0 64 64"><path fill="#ffd23f" d="M32 3A29 29 0 0 0 3.300 36.200C10 30 17.500 31 25 36.600 34.500 43.500 46.500 43 60.900 34A29 29 0 0 0 32 3z"/><path fill="#38b6cf" d="M5.400 43.500A29 29 0 0 0 59.700 41C46 49.500 33.500 50 23.500 42.800 16.500 37.800 10.800 38 5.400 43.500z"/></svg>Playa Brasil</a><p class="autor">${pt ? 'Feito por' : 'Hecho por'} <a href="https://www.linkedin.com/in/facundosolar/" target="_blank" rel="noopener">Facundo Solar</a><span class="act">${pt ? `Atualizado em ${momento(estado.corrida).replace('a las', 'às')}` : `Actualizado el ${momento(estado.corrida)}`}</span></p><nav>${pt ? `<a href="/">Mapa</a><a href="/pt/">Praias</a><a href="${otra ?? '/'}" hreflang="es" lang="es">Español</a>` : `<a href="/">Mapa</a><a href="/playas/">Playas</a><a href="/preguntas/">Preguntas</a><a href="/metodo/">Método</a><a href="/fuentes/">Fuentes</a><a href="/conectar/">IA</a>${otra ? `<a href="${otra}" hreflang="pt-BR" lang="pt-BR">Português</a>` : ''}`}</nav></div></header>
<main class="w"><nav class="migas" aria-label="${pt ? 'Caminho' : 'Ruta'}"><a href="${pt ? '/pt/' : '/'}">${pt ? 'Praias' : 'Inicio'}</a>${migas.slice(0, -1).map(([n, u]) => ` / <a href="${u}">${esc(n)}</a>`).join('')}</nav><h1>${esc(h1)}</h1>
${cuerpo}</main>
<footer><div class="w">${pt ? `<p>Dados da água: INEA via <a href="https://praialimpa.net/rio-de-janeiro/">PraiaLimpa</a>, <a href="https://cetesb.sp.gov.br/praias/">CETESB</a>, <a href="https://balneabilidade.ima.sc.gov.br/">IMA</a> e o órgão ambiental de cada estado, via PraiaLimpa. Clima e mar: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0). Atualizado em ${larga(estado.corrida.slice(0, 10))} às ${hora}, horário de Brasília.</p><p>A recomendação é um critério próprio, não um índice oficial. Na dúvida, siga o órgão ambiental e os guarda-vidas. <a href="/metodo/" hreflang="es">Como calculamos</a> (em espanhol).</p>` : `<p>Datos de agua: INEA vía <a href="https://praialimpa.net/rio-de-janeiro/">PraiaLimpa</a>, <a href="https://cetesb.sp.gov.br/praias/">CETESB</a> e <a href="https://balneabilidade.ima.sc.gov.br/">IMA</a>; en Argentina, <a href="https://caru.org.uy/nuevositio/vigilancia-de-playas/">CARU</a>, <a href="https://www.osmgp.gov.ar/osse/banabilidad/">Obras Sanitarias de Mar del Plata</a> y comunicados. Clima y mar: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0). Actualizado el ${larga(estado.corrida.slice(0, 10))} a las ${hora}, hora de Brasil y Argentina. <a href="/fuentes/">De dónde sale cada número</a>.</p><p>El veredicto es un criterio propio, no un índice oficial. Ante la duda, mandan el organismo ambiental de cada lugar y los guardavidas. <a href="/metodo/">Cómo se calcula</a>. <a href="/conectar/">Conectar a tu IA</a>. <a href="/pt/" hreflang="pt-BR" lang="pt-BR">Praias do Brasil em português</a>.</p>`}</div></footer>${pt ? barraPT(url, otra ?? '/') : barra(url)}</body></html>
`); URLS.push(url); MOD.set(url, mod ?? estado.corrida.slice(0, 10)); };
const MOD = new Map([['/', estado.corrida.slice(0, 10)]]), URLS = ['/'], pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, cuenta = l => { const n = l.playas.filter(b => de(b).v === 'no').length, s = l.playas.filter(b => de(b).v === 'nd').length, [x, z] = esAR(l) ? ['no apta', 'no aptas'] : ['impropia', 'impropias']; return `${pl(l.playas.length, 'playa', 'playas')}, ${esAR(l) && s === l.playas.length ? 'sin dato' : n ? pl(n, x, z) : `ninguna ${x}`}`; };
const celda = e => `<td class="${e.v}"><b>${VEREDICTO[e.v]}</b></td>`;

// ---- preguntas ----
const Q = preguntas({L: LB, LG: GB, LA, GA, serie, clima, i0, de, fecha, larga, num, esc, ruta, VEREDICTO, ordenar}), qPor = new Map(Q.map(x => [x.id, x])), uq = x => `/preguntas/${x.id}/`, plano = t => t.replace(/<[^>]+>/g, '');
const lista = ids => { const v = ids.map(k => qPor.get(k)).filter(Boolean); return `<h2>Preguntas frecuentes</h2><ul class="lk">${v.map(x => `<li><a href="${uq(x)}">${esc(x.q)}</a></li>`).join('')}</ul>`; };
const aMd = t => t.replace(/<h2>(.*?)<\/h2>/g, '\n\n## $1\n').replace(/<thead><tr>(.*?)<\/tr><\/thead>/g, (_, f) => { const k = [...f.matchAll(/<th>(.*?)<\/th>/g)].map(m => m[1]); return `\n| ${k.join(' | ')} |\n|${'---|'.repeat(k.length)}`; })
  .replace(/<tr>(.*?)<\/tr>/g, (_, f) => `\n| ${[...f.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(m => m[1]).join(' | ')} |`).replace(/<li[^>]*>(?:<i><\/i>)?(.*?)<\/li>/g, (_, f) => `\n- ${f.replace(/<b>(apto|impropio|sin muestra)<\/b>$/, ': $1')}`)
  .replace(/<a href="([^"]+)">(.*?)<\/a>/g, (_, u, x) => `[${x}](${u[0] === '/' ? BASE + u : u})`).replace(/<\/(p|ul|table)>/g, '\n\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
const ORG = {'@type': 'Organization', name: 'Playa Brasil', url: BASE + '/'};
for (const x of Q) {
  const url = uq(x), mod = x.datos ? estado.corrida.slice(0, 10) : REVISADO, f = x.fuentes.map(([n, u]) => [n, u[0] === '/' ? BASE + u : u]), cita = `Playa Brasil, “${x.q}”, ${BASE}${url}, actualizado el ${larga(mod)}.`;
  poner(`preguntas/${x.id}.md`, `# ${x.q}\n\n${plano(x.corta)}\n\n${x.datos ? 'Actualizado' : 'Revisado'}: ${mod}\n\n${aMd(x.cuerpo)}\n\n## Fuentes\n${f.map(([n, u]) => `- [${n}](${u})`).join('\n')}\n\nPara citar: ${cita}\n`);
  pagina({url, mod, tipo: 'article', md: `/preguntas/${x.id}.md`, titulo: x.titulo, desc: x.desc, h1: x.q, migas: [['Preguntas', '/preguntas/'], [x.q, url]],
    ld: [{'@type': 'Article', headline: x.q, description: x.desc, inLanguage: 'es-AR', datePublished: PUBLICADO, dateModified: mod, author: ORG, publisher: ORG, mainEntityOfPage: BASE + url, image: BASE + '/og.png', citation: f.map(z => z[1])}, {'@type': 'FAQPage', mainEntity: [{'@type': 'Question', name: x.q, acceptedAnswer: {'@type': 'Answer', text: plano(x.corta)}}]}],
    cuerpo: `<p class="corta">${esc(x.corta)}</p><p class="nota">${x.datos ? 'Datos actualizados el' : 'Revisado el'} ${larga(mod)}.</p>\n${x.cuerpo}\n<h2>Fuentes</h2><ul>${x.fuentes.map(([n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul><p class="nota">Para citar: ${esc(cita)}</p>\n${lista(x.rel).replace('Preguntas frecuentes', 'Seguí leyendo')}`});
}
pagina({url: '/preguntas/', titulo: 'Playas de Brasil y Argentina: preguntas sobre el agua', h1: 'Preguntas sobre las playas', migas: [['Preguntas', '/preguntas/']], desc: 'Playas contaminadas, qué significa imprópria, cuánto esperar tras la lluvia, Río o Búzios, chicos, agua y comida. Respuestas con fuentes oficiales.',
  ld: [{'@type': 'ItemList', itemListElement: Q.map((x, i) => ({'@type': 'ListItem', position: i + 1, name: x.q, url: BASE + uq(x)}))}],
  cuerpo: `<p>Respuestas cortas, con fuentes oficiales y los datos del día.</p>${Q.map(x => `<h2 class="q"><a href="${uq(x)}">${esc(x.q)}</a></h2><p>${esc(x.corta.split(/(?<=\.) /).slice(0, 2).join(' '))}</p>`).join('')}`});

// ---- playas ----
const UFS = Object.keys(PT.UF).filter(u => GB.some(l => l.uf === u)), nUF = u => u === 'RJ' ? 'Río de Janeiro' : ESTADO[u].n, urlUF = u => `/estados/${slug(PT.UF[u][0])}/`, ptUF = u => `/pt/estados/${slug(PT.UF[u][0])}/`, ptLugar = l => `/pt/praias/${l.id}/`;
const km = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * r), y = b[0] - a[0]; return Math.hypot(x, y) * 111.2; };
const mdPlaya = b => { const e = de(b); return `# ${b.nombre}, ${tope(b)}: ${VEREDICTO[e.v]}

- Día: ${fecha} (actualizado ${estado.corrida})
- Motivo: ${e.motivos.join('; ')}
- Puntaje: ${e.puntaje == null ? 'no aplica' : `${e.puntaje} de 100`}
- Última muestra de agua: ${esAR(b) ? b.url ? `${cuando(b)}Fuente: ${b.fuente}, ${b.url}` : 'sin análisis publicado' : `${b.fecha} (${b.fuente})`}

## Puntos de muestreo
${b.puntos.map(p => `- ${p.nombre}: ${estadoP(p.ok)}`).join('\n')}

## Próximos días
| Día | Veredicto | Olas | Agua | Sensación | Lluvia | Ráfagas |
|---|---|---|---|---|---|---|
${D0.map((d, i) => { const x = E.get(b.id)[i], c = x.dia; return `| ${d} | ${VEREDICTO[x.v]} | ${num(x.ola)} m | ${num(x.agua)} °C | ${num(c?.sensacion, 0)} °C | ${c?.lluvia_prob ?? 's/d'}% | ${num(c?.rafagas, 0)} km/h ${cardinal(c?.viento_dir)} |`; }).join('\n')}

## Controles anteriores
${b.historial.filter(h => typeof h[1] === 'number').map(h => `- ${h[0]}: ${Math.round(h[1] * 100)}% de los puntos aptos`).join('\n') || '- Sin historial todavía'}
${b.nota ? `\n${b.nota}\n` : ''}
Fuente: ${BASE}${ruta(b)}
`; };
const muestras = b => b.puntos.map((p, i) => { const m = serie(b, p); if (!m.length) return ''; const q = porque(m, b.norma), t = `${q ? `<p>${q}</p>` : ''}${grafico(m, b.norma)}<div class="scroll">${tabla(m, b.norma, 10)}</div>`;
  return b.puntos.length === 1 ? t : `<details ${i < 2 ? 'open' : ''}><summary>${esc(p.nombre)}: ${estadoP(p.ok)}</summary>${t}</details>`; }).join('');
const enTitulo = b => b.norma === 'RJ' || b.nombre.includes(b.municipio) ? b.nombre : `${b.nombre}, ${b.municipio}`;
for (const b of L) {
  const RJ = b.norma === 'RJ', AR = esAR(b), dulce = b.exposicion === 'río' || b.exposicion === 'lago', e = de(b), mot = e.motivos[0].split('; ')[0], url = ruta(b), l = LG.find(x => x.playas.includes(b)), cerca = l.playas.filter(x => x !== b && ['si', 'ojo'].includes(de(x).v)).map(x => ({b: x, e: de(x), d: km(b.puntos[0].ll, x.puntos[0].ll)})).sort((x, y) => (x.e.v === 'ojo') - (y.e.v === 'ojo') || x.d - y.d).slice(0, 4), N = enTitulo(b), an = textoAnual(b.anual, b.norma);
  const tit = [`${N} hoy: ¿se puede nadar? Agua, olas y clima`, `${N} hoy: ¿se puede nadar?`, `${N}: agua apta o impropia hoy`, `${b.nombre} hoy: ¿se puede nadar?`].find(t => t.length <= 62) ?? b.nombre;
  if (RJ) poner(`playas/${b.id}.md`, mdPlaya(b));
  pagina({url, md: RJ ? `/playas/${b.id}.md` : null, titulo: tit, h1: `¿Se puede nadar hoy en ${N}?`, migas: [['Playas', '/playas/'], ...(AR ? [] : [[nUF(l.uf), urlUF(l.uf)]]), [l.nombre, urlLugar(l)], [b.nombre, url]],
    desc: `${VEREDICTO[e.v]}. ${mot[0].toUpperCase() + mot.slice(1)}. ${b.anual ? `Historial de ${BACTERIA[b.norma]} y pronóstico` : 'Historial de controles y pronóstico'} de 8 días.`,
    ld: [{'@type': 'Beach', name: b.nombre, url: BASE + url, geo: {'@type': 'GeoCoordinates', latitude: b.puntos[0].ll[0], longitude: b.puntos[0].ll[1]}, address: {'@type': 'PostalAddress', addressLocality: b.municipio, addressRegion: AR ? PROVINCIA[b.norma].n : b.uf, addressCountry: AR ? 'AR' : 'BR'}}],
    cuerpo: `<div class="ver ${e.v}"><b>${VEREDICTO[e.v]}</b><span>${esc(e.motivos.join('; '))}. ${dn(fecha)[0].toUpperCase() + dn(fecha).slice(1)} ${larga(fecha)}.</span></div>
<ul class="fch">${fechas(b, estado.fuentes, estado.corrida, fecha).map(([k, x]) => `<li><b>${k}:</b> ${x}</li>`).join('')}</ul>
<p><a href="/#${b.id}">Ver en el mapa</a></p>
${RJ || (AR && b.texto) ? `<p>${esc(b.texto)} ${esc(b.nota)}</p>` : an ? `<p>${an}${b.verano != null ? ` En el verano 2025/26 dio apta el ${num(b.verano)}% de las veces.` : ''}</p>` : ''}
${AR ? `<h2>Calidad del agua</h2><p>${b.url ? `${cuando(b)}Fuente: <a href="${esc(b.url)}">${esc(b.fuente)}</a>.` : 'No encontramos un análisis de agua publicado para esta playa. Preguntá en el municipio y a los guardavidas.'}${b.origen === 'caru' ? ' El valor guía es de 35 enterococos y 200 E. coli cada 100 ml, sobre el promedio de las últimas 5 muestras.' : ''} <a href="/preguntas/que-playas-de-argentina-estan-aptas-para-banarse/">Cómo se controla en Argentina</a>.</p>` : `<h2>Calidad del agua</h2><p>Muestra del ${larga(b.fecha)}, ${esc(b.fuente)}. “Impropio” significa que el agua pasó el límite de ${BACTERIA[b.norma]}, señal de cloaca. <a href="/preguntas/que-significa-praia-impropria/">Cuál es el límite</a>.</p>
<ul class="pts">${b.puntos.map(p => `<li class="${kl(p.ok)}"><i></i>${esc(p.nombre)}<b>${estadoP(p.ok)}</b></li>`).join('')}</ul>`}
${sinHistoria(b) ? '' : `<h2>Historial de muestras</h2>${muestras(b)}<p class="nota">${b.puntos.some(p => serie(b, p).length > 10) ? 'La tabla muestra las últimas 10; el gráfico, las últimas 30. ' : ''}${nota(b)}${fs.existsSync(new URL(`datos/historial/${lugarId(b)}.json`, S)) ? ` <a href="/datos/historial/${lugarId(b)}.json">Historial completo en JSON</a>.` : ''}${RJ && b.verano != null ? ` En el verano 2025/26 dio apta el ${num(b.verano)}% de las muestras.` : ''}</p>`}
<h2>Próximos 8 días</h2><div class="scroll"><table><thead><tr><th>Día</th><th>Veredicto</th>${dulce ? '' : '<th>Olas</th><th>Agua</th>'}<th>Sensación</th><th>Lluvia</th><th>UV</th><th>Ráfagas</th></tr></thead><tbody>${D0.map((d, i) => { const x = E.get(b.id)[i], c = x.dia; return `<tr><th>${dn(d).slice(0, 3)} ${corta(d)}</th>${celda(x)}${dulce ? '' : `<td>${num(x.ola)} m</td><td>${num(x.agua, 0)} °C</td>`}<td>${num(c?.sensacion, 0)} °C</td><td>${c?.lluvia_prob ?? 's/d'}%</td><td>${num(c?.uv, 0)}</td><td>${num(c?.rafagas, 0)} km/h ${cardinal(c?.viento_dir)}</td></tr>`; }).join('')}</tbody></table></div>
<p class="nota">Tipo de playa: ${EXPOSICION[b.exposicion]}${RJ || AR ? '' : ', así que en bahías y canales las olas suelen ser menores'}. ${b.origen === 'costa' ? '' : `El veredicto de los días siguientes usa la última muestra de agua: puede cambiar con el próximo ${AR ? 'control' : 'boletín'}.`}${e.marea.length ? ` Marea de hoy: ${e.marea.map(m => `${m[1]} ${m[0]}`).join(', ')}.` : ''}</p>
${cerca.length ? `<h2>Alternativas en ${esc(l.nombre)}</h2><ul class="lk">${cerca.map(x => `<li><a href="${ruta(x.b)}">${esc(x.b.nombre)}</a>, a ${num(x.d, x.d < 10 ? 1 : 0)} km: ${VEREDICTO[x.e.v].toLowerCase()}</li>`).join('')}</ul>` : ''}
${lista(AR ? ['que-playas-de-argentina-estan-aptas-para-banarse', 'que-pasa-si-me-meto-en-una-playa-impropia', 'que-valor-de-enterococos-o-e-coli-es-peligroso', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia'] : [['copacabana', 'ipanema', 'leblon'].includes(b.id) ? 'se-puede-nadar-en-copacabana-ipanema-y-leblon' : b.exposicion === 'reparada' ? 'playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios' : l.id === 'florianopolis' ? 'playas-mas-limpias-de-florianopolis' : ['bombinhas', 'itapema', 'porto-belo', 'balneario-camboriu'].includes(l.id) ? 'bombinhas-itapema-porto-belo-o-camboriu' : ['ubatuba', 'ilhabela', 'sao-sebastiao', 'caraguatatuba', 'guaruja'].includes(l.id) ? 'ubatuba-ilhabela-sao-sebastiao-o-guaruja' : RJ ? 'como-elegir-una-playa-en-rio-y-buzios' : 'que-playas-de-brasil-estan-limpias-todo-el-ano', 'que-significa-praia-impropria', 'que-valor-de-enterococos-o-e-coli-es-peligroso', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia'])}`});
}

// ---- estados ----
/** Playas con todos sus puntos aptos: lo oficial, sin mirar lluvia ni olas. */
const aptas = M => M.filter(b => { const e = de(b); return e.medidos > 0 && e.aptos === e.medidos; }).length;
const cont = (M, v) => M.filter(b => de(b).v === v).length, ultima = M => M.reduce((m, b) => b.fecha > m ? b.fecha : m, '');
/** Clima y mar de 8 días para una ciudad: el pronóstico es por zona, así que vale para sus playas. */
const semana = (b, pt) => { const mar = !['río', 'lago'].includes(b.exposicion), z = clima.mar[b.mar]; return `<div class="scroll"><table><thead><tr><th>${pt ? 'Dia' : 'Día'}</th><th>Máxima</th><th>${pt ? 'Sensação' : 'Sensación'}</th><th>${pt ? 'Chuva' : 'Lluvia'}</th><th>UV</th><th>${pt ? 'Rajadas' : 'Ráfagas'}</th>${mar ? `<th>${pt ? 'Ondas' : 'Olas'}</th><th>${pt ? 'Água' : 'Agua'}</th>` : ''}</tr></thead><tbody>${D0.map((d, i) => { const c = E.get(b.id)[i].dia, dd = new Date(d + 'T12:00Z').getUTCDay(); return `<tr><th>${(pt ? PT.DIAS : DN)[dd].slice(0, 3)} ${corta(d)}</th><td>${num(c?.tmax, 0)} °C</td><td>${num(c?.sensacion, 0)} °C</td><td>${c?.lluvia_prob ?? 's/d'}%</td><td>${num(c?.uv, 0)}</td><td>${num(c?.rafagas, 0)} km/h</td>${mar ? `<td>${num(z?.olas?.[i])} m</td><td>${num(z?.agua?.[i], 0)} °C</td>` : ''}</tr>`; }).join('')}</tbody></table></div>`; };
const resumen = (M, pt) => `<p class="res"><b class="si">${cont(M, 'si')} ${pt ? 'para ir' : 'para ir'}</b><b class="ojo">${cont(M, 'ojo')} ${pt ? 'com cuidado' : 'con cuidado'}</b><b class="no">${cont(M, 'no')} ${pt ? 'impróprias' : 'impropias'}</b>${cont(M, 'nd') ? `<b class="nd">${cont(M, 'nd')} ${pt ? 'sem dado' : 'sin dato'}</b>` : ''}</p>`;
const mejores = (M, n) => M.map(b => ({b, e: de(b)})).filter(x => x.e.v === 'si').sort(ordenar).slice(0, n);
for (const u of UFS) {
  const ls = GB.filter(l => l.uf === u).sort((a, b) => b.playas.length - a.playas.length || a.nombre.localeCompare(b.nombre)), M = ls.flatMap(l => l.playas), n = nUF(u), [np, enp] = PT.UF[u], ult = ultima(M), top = mejores(M, 10), org = u === 'RJ' ? 'INEA' : ESTADO[u].org, bac = u === 'RJ' ? 'enterococos o coliformes' : ESTADO[u].bac, malas = M.filter(b => de(b).v === 'no');
  const tabla = pt => `<div class="scroll"><table><thead><tr><th>${pt ? 'Cidade' : 'Ciudad'}</th><th>${pt ? 'Praias' : 'Playas'}</th><th>Para ir</th><th>${pt ? 'Com cuidado' : 'Con cuidado'}</th><th>${pt ? 'Impróprias' : 'Impropias'}</th><th>${pt ? 'Último boletim' : 'Último control'}</th></tr></thead><tbody>${ls.map(l => `<tr><th><a href="${pt ? ptLugar(l) : urlLugar(l)}">${esc(pt ? PT.nombre(l) : l.nombre)}</a></th><td>${l.playas.length}</td><td>${cont(l.playas, 'si')}</td><td>${cont(l.playas, 'ojo')}</td><td>${cont(l.playas, 'no')}</td><td>${larga(ultima(l.playas))}</td></tr>`).join('')}</tbody></table></div>`;
  const it = (b, e, pt) => `<li><a href="${ruta(b)}"${pt ? ' hreflang="es"' : ''}>${esc(b.nombre)}</a>, ${esc(b.municipio)}: ${esc((pt ? PT.motivos(e.motivos) : e.motivos)[0] ?? '')}</li>`;
  pagina({url: urlUF(u), otra: ptUF(u), titulo: `Playas de ${n}: cuáles están aptas hoy`, h1: `Playas de ${n}: cuáles están aptas hoy`, migas: [['Playas', '/playas/'], [n, urlUF(u)]],
    desc: `${aptas(M)} de ${M.length} playas de ${n} con agua apta y ${malas.length} impropias hoy, en ${pl(ls.length, 'ciudad', 'ciudades')}. Olas, viento y clima. Control del ${larga(ult)}.`,
    cuerpo: `${resumen(M)}<p>Seguimos ${M.length} playas en ${pl(ls.length, 'ciudad', 'ciudades')} de ${n}. El control del agua lo hace ${org} y mide ${bac}. ${aptas(M)} tienen el agua apta en todos sus puntos; “con cuidado” también cuenta lluvia, olas o un historial cambiante. Estado del ${dn(fecha)} ${larga(fecha)}.</p>
${top.length ? `<h2>Las mejores para hoy</h2><ul class="lk">${top.map(({b, e}) => it(b, e)).join('')}</ul>` : ''}
<h2>Ciudad por ciudad</h2>${tabla()}
${malas.length ? `<h2>Con agua impropia</h2><p>${malas.map(b => `<a href="${ruta(b)}">${esc(b.nombre)}</a> (${esc(b.municipio)})`).join(', ')}.</p>` : ''}
<p class="nota">“Impropia” significa que el agua pasó el límite de ${bac}. Si llovió fuerte, esperá 24 horas aunque figure apta. <a href="/metodo/">Cómo se decide</a>.</p>
${lista([u === 'SC' ? 'bombinhas-itapema-porto-belo-o-camboriu' : u === 'SP' ? 'ubatuba-ilhabela-sao-sebastiao-o-guaruja' : u === 'RJ' ? 'como-elegir-una-playa-en-rio-y-buzios' : GRUPO.NE.includes(u) ? 'que-playas-del-nordeste-de-brasil-estan-aptas' : 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'que-playas-de-brasil-estan-limpias-todo-el-ano', 'que-mide-cada-estado-para-decir-si-una-playa-esta-apta'])}`});
  pagina({url: ptUF(u), otra: urlUF(u), lang: 'pt-BR', titulo: [`Balneabilidade ${enp}: praias próprias para banho hoje`, `Praias próprias para banho hoje: ${np}`].find(t => t.length <= 62) ?? `Balneabilidade ${enp} hoje`, h1: `Balneabilidade ${enp}: praias próprias para banho hoje`, migas: [[np, ptUF(u)]],
    desc: `${aptas(M)} de ${M.length} praias com água própria e ${malas.length} impróprias para banho hoje, em ${pl(ls.length, 'cidade', 'cidades')}. Ondas, vento e clima. Boletim de ${larga(ult)}.`,
    cuerpo: `${resumen(M, true)}<p>Acompanhamos ${M.length} praias em ${pl(ls.length, 'cidade', 'cidades')}. Quem controla a água é ${org === 'cada municipio' ? 'cada município' : `o órgão ambiental (${org})`}, que mede ${PT.bacteria(bac).replace('enterococos o ', 'enterococos ou ')}. ${aptas(M)} estão próprias em todos os pontos; “com cuidado” também considera chuva, ondas ou histórico instável. Situação de ${larga(fecha)}.</p>
${top.length ? `<h2>As melhores para hoje</h2><ul class="lk">${top.map(({b, e}) => it(b, e, true)).join('')}</ul>` : ''}
<h2>Cidade por cidade</h2>${tabla(true)}
${malas.length ? `<h2>Praias impróprias para banho</h2><p>${malas.map(b => `<a href="${ruta(b)}" hreflang="es">${esc(b.nombre)}</a> (${esc(b.municipio)})`).join(', ')}.</p>` : ''}
<p class="nota">“Imprópria” quer dizer que a água passou do limite de bactérias. Depois de chuva forte, espere 24 horas mesmo que a praia esteja própria.</p>`});
}

// ---- lugares ----
const mdLugar = l => { const t = l.playas.map(b => ({b, e: de(b)})).sort(ordenar); return `## ${l.nombre} (${l.uf})\n\n${t.map(({b, e}) => `- ${b.nombre}: ${VEREDICTO[e.v]}${e.puntaje != null ? ` (${e.puntaje}/100)` : ''}. ${e.motivos.join('; ')}. Olas ${num(e.ola)} m. Muestra ${b.fecha}.`).join('\n')}\n`; };
for (const l of LG) {
  const t = l.playas.map(b => ({b, e: de(b)})).sort(ordenar), n = v => t.filter(x => x.e.v === v).length, url = urlLugar(l), ult = l.playas.reduce((m, b) => b.fecha > m ? b.fecha : m, ''), sis = t.filter(x => x.e.v === 'si'), bien = sis.length > 3 && sis[0].e.puntaje === sis.at(-1).e.puntaje ? [] : sis.slice(0, 3).map(x => x.b.nombre), RJ = l.norma === 'RJ', AR = esAR(l), sinAgua = l.playas.every(b => b.origen === 'costa' && !b.prohibido), deL = LG.some(x => x !== l && x.nombre === l.nombre) ? `Playas de ${l.nombre} (${l.uf})` : l.nombre.startsWith('Partido') ? `Playas del ${l.nombre}` : `Playas de ${l.nombre}`, dulce = l.playas.every(b => b.exposicion === 'río' || b.exposicion === 'lago'), AN = l.playas.some(b => b.anual), c = t[0].e;
  poner(`lugares/${l.id}.md`, `# Playas de ${l.nombre}, ${fecha}\n\nActualizado ${estado.corrida}. Última muestra de agua: ${ult}.\n\n${mdLugar(l)}\nFuente: ${BASE}${url}\n`);
  pagina({url, md: `/lugares/${l.id}.md`, titulo: sinAgua ? `${deL}: olas, viento, marea y clima hoy` : `${deL} aptas para bañarse hoy`, h1: sinAgua ? `${deL}: cómo está el mar hoy` : `${deL}: cuáles están aptas hoy`, migas: [['Playas', '/playas/'], ...(AR ? [] : [[nUF(l.uf), urlUF(l.uf)]]), [l.nombre, url]], otra: AR ? null : ptLugar(l),
    desc: sinAgua ? `Olas, viento, marea, agua y clima de hoy y los próximos 8 días en ${pl(t.length, 'playa', 'playas')} de ${l.nombre}. Todavía no hay un análisis de agua publicado.` : `${AR ? `${n('si')} de ${t.length} playas de ${l.nombre} para ir hoy` : `${aptas(l.playas)} de ${pl(t.length, 'playa', 'playas')} de ${l.nombre} con agua apta hoy`}${bien.length && bien.join().length < 55 ? `${AR ? ': ' : '. Mejores: '}${bien.join(', ')}` : ''}. ${n('no')} ${AR ? 'para no meterse. Datos al' : 'con agua impropia. Muestra del'} ${larga(ult)}.`,
    cuerpo: `<p class="res"><b class="si">${n('si')} para ir</b><b class="ojo">${n('ojo')} con cuidado</b><b class="no">${n('no')} ${AR ? 'para no meterse' : 'impropias'}</b>${n('nd') ? `<b class="nd">${n('nd')} sin dato</b>` : ''}</p>
<p>${bien.length ? `Las mejores para hoy, ${dn(fecha)} ${larga(fecha)}: <b>${esc(bien.join(', '))}</b>. ` : ''}${AR ? `${sinAgua ? 'No encontramos un análisis de agua publicado para estas playas. ' : 'Fuente del agua: '}${sinAgua ? '' : [...new Map(l.playas.filter(b => b.url).map(b => [b.fuente, b.url]))].map(([f, u]) => `<a href="${esc(u)}">${esc(f)}</a>`).join(', ')}${sinAgua ? '' : '.'}` : `Última muestra de agua: ${larga(ult)} (${esc(l.playas[0].fuente)}).`}${c.dia ? ` Hoy: máxima de ${num(c.dia.tmax, 0)} °C, sensación de ${num(c.dia.sensacion, 0)} °C, ${c.dia.lluvia_prob}% de chance de lluvia y ráfagas de ${num(c.dia.rafagas, 0)} km/h.` : ''}</p>
<div class="scroll"><table><thead><tr><th>Playa</th><th>Hoy</th>${AR ? '' : '<th>Puntos aptos</th>'}${AN ? '<th>Dentro del límite, 12 meses</th>' : ''}${dulce ? '' : '<th>Olas</th>'}<th>Por qué</th></tr></thead><tbody>${t.map(({b, e}) => `<tr id="${b.id}"><th><a href="${ruta(b)}">${esc(b.nombre)}</a></th>${celda(e)}${AR ? '' : `<td>${e.aptos} de ${e.medidos}</td>`}${!AN ? '' : `<td>${b.anual ? `${num((1 - b.anual.sobre / b.anual.n) * 100, 0)}% de ${b.anual.n}` : 's/d'}</td>`}${dulce ? '' : `<td>${num(e.ola)} m</td>`}<td class="tx">${esc(e.motivos.join('; '))}</td></tr>`).join('')}</tbody></table></div>
<p class="nota">${AR ? 'En Argentina no hay un boletín nacional: cada lugar informa a su manera.' : `“Impropia” significa que el agua pasó el límite de ${BACTERIA[l.norma]}.`} Si llovió fuerte, esperá 24 horas aunque figure apta. <a href="/metodo/">Cómo se decide</a>.${RJ || dulce ? '' : ' Las olas son del mar abierto más cercano: en bahías y canales suelen ser menores.'}</p>
<h2>Clima y mar en ${esc(l.nombre)}, próximos 8 días</h2>${semana(l.playas[0])}${RJ ? `<p class="nota">Pronóstico tomado en ${esc(l.playas[0].nombre)}, con olas de mar abierto. El de cada playa está en su página.</p>` : ''}
${lista([AR ? 'que-playas-de-argentina-estan-aptas-para-banarse' : l.id === 'balneario-camboriu' ? 'se-puede-nadar-en-balneario-camboriu' : RJ ? 'rio-o-buzios-donde-esta-mas-limpia-el-agua' : 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'que-pasa-si-me-meto-en-una-playa-impropia', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia'])}`});
}

// ---- portugués: solo Brasil ----
for (const l of GB) {
  const M = l.playas, t = M.map(b => ({b, e: de(b)})).sort(ordenar), url = ptLugar(l), n = PT.nombre(l), enC = PT.em(l), ult = ultima(M), sis = t.filter(x => x.e.v === 'si'), bien = sis.length > 3 && sis[0].e.puntaje === sis.at(-1).e.puntaje ? [] : sis.slice(0, 3).map(x => x.b.nombre), no = cont(M, 'no'), c = t[0].e, h1 = `Praias próprias para banho ${enC} hoje`, uf = `(${l.uf})`;
  pagina({url, otra: urlLugar(l), lang: 'pt-BR', titulo: [`Balneabilidade ${enC} ${uf}: praias próprias para banho hoje`, `Balneabilidade ${enC} ${uf}: praias próprias hoje`, `Praias próprias ${enC} hoje`].find(x => x.length <= 62) ?? `Praias próprias: ${n}`, h1, migas: [[PT.UF[l.uf][0], ptUF(l.uf)], [n, url]],
    desc: `${aptas(M)} de ${pl(t.length, 'praia', 'praias')} ${enC} com água própria para banho; ${no} ${no === 1 ? 'imprópria' : 'impróprias'}. Boletim de ${larga(ult)}, ondas, chuva e previsão de 8 dias.`,
    ld: [{'@type': 'ItemList', name: h1, itemListElement: t.map(({b}, i) => ({'@type': 'ListItem', position: i + 1, name: b.nombre, url: BASE + ruta(b)}))}],
    cuerpo: `${resumen(M, true)}<p>${aptas(M)} de ${pl(M.length, 'praia', 'praias')} com água própria em todos os pontos. ${bien.length ? `As melhores para hoje, ${larga(fecha)}: <b>${esc(bien.join(', '))}</b>. ` : ''}Última amostra de água: ${larga(ult)} (${esc(PT.fuente(M[0].fuente))}).${c.dia ? ` Hoje: máxima de ${num(c.dia.tmax, 0)} °C, sensação de ${num(c.dia.sensacion, 0)} °C, ${c.dia.lluvia_prob}% de chance de chuva e rajadas de ${num(c.dia.rafagas, 0)} km/h.` : ''}</p>
<div class="scroll"><table><thead><tr><th>Praia</th><th>Hoje</th><th>Pontos próprios</th>${M.some(b => b.anual) ? '<th>Dentro do limite, 12 meses</th>' : ''}<th>Ondas</th><th>Por quê</th></tr></thead><tbody>${t.map(({b, e}) => `<tr><th><a href="${ruta(b)}" hreflang="es">${esc(b.nombre)}</a></th><td class="${e.v}"><b>${PT.VER[e.v]}</b></td><td>${e.aptos} de ${e.medidos}</td>${M.some(x => x.anual) ? `<td>${b.anual ? `${num((1 - b.anual.sobre / b.anual.n) * 100, 0)}% de ${b.anual.n}` : 's/d'}</td>` : ''}<td>${num(e.ola)} m</td><td class="tx">${esc(PT.motivos(e.motivos).join('; '))}</td></tr>`).join('')}</tbody></table></div>
<p class="nota">“Imprópria” quer dizer que a água passou do limite de ${PT.bacteria(ESTADO[l.norma].bac)}. Depois de chuva forte, espere 24 horas mesmo que a praia esteja própria.${l.norma === 'RJ' ? '' : ' As ondas são do mar aberto mais próximo: em baías e canais costumam ser menores.'}</p>
<h2>Tempo e mar ${esc(enC)}, próximos 8 dias</h2>${semana(M[0], true)}${l.norma === 'RJ' ? `<p class="nota">Previsão tirada em ${esc(M[0].nombre)}, com ondas de mar aberto.</p>` : ''}
<p><a href="${ptUF(l.uf)}">Balneabilidade ${PT.UF[l.uf][1]}, cidade por cidade</a>. <a href="/">Ver no mapa</a>.</p>`});
}
pagina({url: '/pt/', otra: '/', lang: 'pt-BR', titulo: 'Balneabilidade: praias próprias para banho hoje no Brasil', h1: 'Praias próprias para banho hoje no Brasil', migas: [],
  desc: `Balneabilidade de ${LB.length} praias em ${GB.length} cidades: ${cont(LB, 'no')} estão impróprias hoje. Ondas, vento, chuva e temperatura do mar. Atualizado todos os dias.`,
  ld: [{'@type': 'WebPage', name: 'Praias próprias para banho hoje no Brasil', inLanguage: 'pt-BR', url: BASE + '/pt/', dateModified: estado.corrida.slice(0, 10)}],
  cuerpo: `${resumen(LB, true)}<p>Juntamos o boletim oficial de balneabilidade de cada estado com ondas, vento, chuva e calor, para você decidir a qual praia ir. São ${LB.length} praias em ${GB.length} cidades, com atualização diária. <a href="/">Abrir o mapa</a>.</p>
${UFS.map(u => { const v = GB.filter(l => l.uf === u); return `<h2><a href="${ptUF(u)}">${PT.UF[u][0]}</a></h2><ul class="gr">${v.map(l => { const n = cont(l.playas, 'no'); return `<li><a href="${ptLugar(l)}">${esc(PT.nombre(l))}</a><span>${pl(l.playas.length, 'praia', 'praias')}, ${n ? pl(n, 'imprópria', 'impróprias') : 'nenhuma imprópria'}</span></li>`; }).join('')}</ul>`; }).join('')}
<h2>O que significa praia imprópria</h2><p>É a classificação oficial (norma CONAMA 274/2000) para a água que passou do limite de enterococos, E. coli ou coliformes, sinal de esgoto. Por isso uma praia pode aparecer imprópria mesmo que a última amostra tenha dado bem: também contam as cinco últimas.</p>
<h2>Depois da chuva</h2><p>Se choveu forte, espere 24 horas antes de entrar no mar, mesmo que a praia esteja própria. Evite sempre canais, rios e saídas de esgoto.</p>
<h2>Emergências</h2><p>SAMU 192. Bombeiros e guarda-vidas 193.</p>`});

// ---- índice, método y conexión ----
const KS = Object.keys(ESTADO).filter(k => LG.some(l => l.norma === k)), nEst = new Set(LB.map(b => b.uf)).size, PS = Object.keys(PROVINCIA).filter(k => GA.some(l => l.norma === k));
const tot = (v, M = L) => M.filter(b => de(b).v === v).length;
pagina({url: '/playas/', titulo: `Playas de Brasil${LA.length ? ' y Argentina' : ''}: agua apta o impropia hoy`, h1: `Playas de Brasil${LA.length ? ' y Argentina' : ''}, ciudad por ciudad`, migas: [['Playas', '/playas/']], desc: `Estado de ${LB.length} playas de Brasil${LA.length ? ` y ${LA.length} de Argentina` : ''}: ${tot('no', LB)} de Brasil con agua impropia. Se actualiza todos los días.`,
  cuerpo: `<p>En Brasil seguimos ${LB.length} playas de ${GB.length} ciudades: ${tot('no', LB)} tienen agua impropia en todos sus puntos.${LA.length ? ` En <a href="#argentina">Argentina</a> seguimos ${LA.length} playas de ${GA.length} ciudades: en ${tot('no', LA)} no conviene meterse y ${tot('nd', LA)} no tienen un análisis de agua vigente.` : ''}</p>${KS.map(k => `<h2><a href="${urlUF(k === 'RI' ? 'RJ' : k)}">${k === 'RJ' ? 'Río de Janeiro y Búzios' : ESTADO[k].n}</a></h2><ul class="gr">${LG.filter(l => l.norma === k).map(l => `<li><a href="${urlLugar(l)}">${esc(l.nombre)}</a><span>${cuenta(l)}</span></li>`).join('')}</ul>`).join('')}
${LA.length ? `<h2 id="argentina">Argentina</h2><p>No hay un control nacional publicado. Están el río Uruguay y Mar del Plata, que informan seguido; el resto de la costa bonaerense, casi siempre solo con mar y clima; y otros lugares donde hubo un comunicado. <a href="/preguntas/que-playas-de-argentina-estan-aptas-para-banarse/">Qué falta y por qué</a>.</p>${PS.map(k => `<h2>${PROVINCIA[k].n}</h2><ul class="gr">${GA.filter(l => l.norma === k).map(l => `<li><a href="${urlLugar(l)}">${esc(l.nombre)}</a><span>${cuenta(l)}</span></li>`).join('')}</ul>`).join('')}` : ''}
<h2>Río y Búzios, playa por playa</h2><ul class="gr">${L.filter(b => b.norma === 'RJ').map(b => `<li class="${de(b).v}"><a href="${ruta(b)}">${esc(b.nombre)}</a><span>${VEREDICTO[de(b).v]}</span></li>`).join('')}</ul>`});
pagina({url: '/metodo/', mod: REVISADO, titulo: 'Qué significa agua impropia y cómo decidimos', h1: 'Qué significa “impropia” y cómo decidimos', migas: [['Método', '/metodo/']], desc: 'Qué mide la balneabilidad en Brasil y Argentina, cuándo una playa es impropia, cómo se calcula el puntaje y qué comer en la playa.',
  cuerpo: `<h2>Impropia</h2><p>Es la clasificación oficial de Brasil para el agua que pasa el límite de enterococos, E. coli o coliformes, según el estado (norma CONAMA 274/2000). En Río, el INEA declara impropio un punto si pasa cualquiera de estas dos cosas:</p><ul><li>la última muestra dio más de 400 enterococos cada 100 ml;</li><li>al menos 2 de las últimas 5 dieron más de 100.</li></ul><p>Por eso una playa puede figurar impropia aunque la última muestra haya dado bien. Los demás estados usan la misma regla con la bacteria que miden: <a href="/preguntas/que-mide-cada-estado-para-decir-si-una-playa-esta-apta/">estado por estado</a>.</p>
<h2>Argentina</h2><p>No hay una clasificación nacional. En el río Uruguay, CARU publica los valores y nosotros los comparamos con su valor guía:</p><p class="for">Promedio = (Muestra 1 × Muestra 2 × … × Muestra 5) ^ (1 / 5)</p><ul><li><b>Muestra 1 a 5:</b> las últimas cinco, en bacterias cada 100 ml.</li><li><b>Promedio:</b> la media geométrica. En palabras: se multiplican las cinco y se saca la raíz quinta, así un solo pico pesa menos que en un promedio común.</li></ul><p>Si el promedio pasa de 35 enterococos o de 200 E. coli, la playa figura como no apta. Entran muestras de hasta 150 días atrás, para no mezclar temporadas. Con menos de 5 hacemos la misma cuenta con las que hay y la marcamos con cuidado. Con cianobacterias en alerta 2, no apta. En Mar del Plata usamos la categoría que publica Obras Sanitarias; en el resto, lo que dijo el organismo o la prensa.</p>
<h2>Veredicto</h2><ul><li><b>Andá:</b> todos los puntos aptos y ninguna alerta.</li><li><b>Con cuidado:</b> algún punto impropio, historial cambiante, mal verano anterior, lluvia de 5 mm o más ese día o el anterior, olas de más de 1,5 m o una muestra de más de 3 semanas.</li><li><b>No te metas al agua:</b> ningún punto apto en el último control o, en Argentina, baño prohibido.</li><li><b>Sin dato:</b> no hay muestra de los últimos 60 días.</li></ul>
<h2>Puntaje</h2><p class="for">Puntaje = Último control × 35 + Historial de controles × 15 + Verano pasado × 10 + Mar × 20 + Clima × 20</p><ul><li><b>Último control:</b> parte de los puntos aptos, de 0 a 1.</li><li><b>Historial de controles:</b> promedio de los últimos 6, de 0 a 1.</li><li><b>Verano pasado:</b> parte de las muestras aptas en 2025/26, de 0 a 1. En Río y Búzios sale de PraiasHoje; en San Pablo y Santa Catarina, de las muestras que guardamos. En los demás no lo tenemos. Si falta, esos 10 puntos pasan al historial.</li><li><b>Mar:</b> 1 con olas de hasta 0,6 m y 0 desde 2 m.</li><li><b>Clima:</b> 1 menos descuentos por lluvia probable, sensación de más de 36 °C y ráfagas.</li></ul><p>En palabras: 60 de los 100 puntos dependen del agua y 40 del día. Es un criterio propio, no un índice oficial.</p>
<h2>Comida y agua en la playa</h2><ul><li><a href="/preguntas/que-se-puede-comer-en-la-playa-en-rio/">Qué comer en la playa en Río</a> y qué evitar.</li><li><a href="/preguntas/se-puede-tomar-agua-de-la-canilla-en-rio-y-buzios/">Agua de la canilla</a>: mejor embotellada o filtrada.</li></ul>
<h2>Reglas para meterse</h2><ul><li>Si llovió fuerte, esperá 24 horas aunque la playa figure apta.</li><li>Nunca cerca de canales, ríos o desagües.</li><li>Emergencias en Brasil: SAMU 192, bomberos y guardavidas 193. En Argentina: 911, ambulancia 107 y Prefectura 106.</li></ul>`});
// ---- fuentes ----
{ const b = porId.get('sp-ubatuba-itagua') ?? L.find(x => x.uf === 'SP'), e = de(b), m = serie(b, b.puntos[0]).at(-1), ej = {Apto: `${estadoP(b.puntos[0].ok)}, ${corta(b.fecha)}`, Valor: m?.[2] != null ? `${mil(m[2])} enterococos` : '', Verano: b.verano != null ? `${num(b.verano)}% apta` : ''};
  const fila = ([n, v, t, x]) => `<tr><th scope="row">${n}${v ? `<small>${v}</small>` : ''}<i class="${t}">${TIPO[t]}</i></th><td>${x}</td></tr>`, tb = v => `<table class="fx"><thead><tr><th>Número</th><th>De dónde sale</th></tr></thead><tbody>${v.map(fila).join('')}</tbody></table>`;
  const NF = {boletines: 'Agua de Río y Búzios, vía PraiaLimpa', sp: 'Agua de San Pablo, CETESB', sc: 'Agua de Santa Catarina, IMA', historial: 'Historial de muestras', ...(KS.length > 3 ? {resto: 'Agua de los demás estados, vía PraiaLimpa'} : {}), ...(LA.length ? {argentina: 'Agua de Argentina: CARU, Mar del Plata y comunicados'} : {}), clima: 'Pronóstico y mar, Open-Meteo', valores: 'Valores del INEA para Río'};
  pagina({url: '/fuentes/', titulo: 'De dónde sale cada dato de Playa Brasil', h1: 'De dónde sale cada número', migas: [['Fuentes', '/fuentes/']], desc: 'Origen de cada número del sitio: qué es dato oficial de INEA, CETESB e IMA, qué es pronóstico de un modelo y qué es una cuenta nuestra.',
    cuerpo: `<p>Cada número lleva una etiqueta según su origen:</p><ul class="or"><li><i class="of">${TIPO.of}</i> lo publica el organismo ambiental del estado, que toma la muestra y la analiza.</li><li><i class="mo">${TIPO.mo}</i> es un pronóstico calculado por computadora. Nadie lo midió en la playa.</li><li><i class="cu">${TIPO.cu}</i> lo calculamos nosotros con los anteriores.</li><li><i class="pr">${TIPO.pr}</i> salió en un diario. Aparece en la descripción de tres playas de Río y en varias de Argentina.</li></ul>
<p>Los números de ejemplo son de <a href="${ruta(b)}">${esc(b.nombre)}, ${esc(b.municipio)}</a>, el ${larga(fecha)}.</p>
<h2>Agua en San Pablo</h2>${tb(oAgua('SP').map(([n, t, x]) => [n, ej[n.split(' ')[0]] ?? '', t, x]))}
<h2>Agua en Santa Catarina</h2>${tb(oAgua('SC').map(([n, t, x]) => [n, '', t, x]))}
<h2>Agua en Río y Búzios</h2>${tb(oAgua('RJ').map(([n, t, x]) => [n, '', t, x]))}
${KS.some(k => !['RJ', 'SP', 'SC'].includes(k)) ? `<h2>Agua en los demás estados</h2>${tb(oAgua(KS.find(k => !['RJ', 'SP', 'SC'].includes(k))).map(([n, t, x]) => [n, '', t, n.startsWith('Apto') ? x.replace(/^La pone .*?\. La/, 'La pone el organismo de cada estado; en Espírito Santo, cada municipio. La') : x]))}<div class="scroll"><table><thead><tr><th>Estado</th><th>Controla</th><th>Mide</th><th>Playas</th><th>Último control</th></tr></thead><tbody>${KS.filter(k => !['RJ', 'SP', 'SC'].includes(k)).map(k => { const v = L.filter(b => b.norma === k); return `<tr><th>${ESTADO[k].n}</th><td>${ESTADO[k].org}</td><td>${ESTADO[k].bac}</td><td>${v.length}</td><td>${larga(v.reduce((m, b) => b.fecha > m ? b.fecha : m, ''))}</td></tr>`; }).join('')}</tbody></table></div><p class="nota">Sin datos por ahora: Rio Grande do Norte (Natal, Pipa), Piauí, Pará y Amapá. PraiaLimpa no los trae.</p>` : ''}
${LA.length ? `<h2>Agua en Argentina: río Uruguay</h2>${tb(aguaAR('caru').map(([n, t, x]) => [n, '', t, x]))}<h2>Agua en Argentina: Mar del Plata</h2>${tb(aguaAR('mdp').map(([n, t, x]) => [n, '', t, x]))}<h2>Agua en Argentina: comunicados y prensa</h2><p>Los cargamos a mano. Vencen a los 60 días, salvo las prohibiciones.</p><div class="scroll"><table><thead><tr><th>Playa</th><th>Fuente</th><th>Fecha</th></tr></thead><tbody>${LA.filter(b => b.origen === 'pub').map(b => `<tr><th><a href="${ruta(b)}">${esc(b.nombre)}</a></th><td><a href="${esc(b.url)}">${esc(b.fuente)}</a></td><td>${b.prohibido ? 'vigente' : larga(b.fecha)}</td></tr>`).join('')}</tbody></table></div>` : ''}
<h2>Mar y clima</h2>${tb(oDia(b, e))}<p>Hay un punto de pronóstico por ciudad, a mitad de su costa: dos playas de la misma ciudad muestran el mismo clima. En la ciudad de Río hay dos para el clima y cuatro para el mar; en Búzios, uno y dos. Solo en Río y Búzios corregimos las olas según el reparo de cada playa: ×0,7 si es semiabierta y ×0,4 si es reparada.</p>
<h2>Decisión</h2>${tb(decision(e))}
<h2>Mapa y ubicaciones</h2>${tb([['Puntos en San Pablo y Santa Catarina', '', 'of', 'Las coordenadas que publican CETESB e IMA.'], ...(KS.length > 3 ? [['Puntos en los demás estados', '', 'cu', 'Del archivo abierto del <a href="https://dados.mma.gov.br/dataset/combate_lixo_mar">Ministerio de Ambiente de Brasil</a> (2021 y 2022) cuando está ahí; si no, de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, por el nombre de la playa. En ese caso todos sus puntos se ven en el mismo lugar.']] : []), ['Puntos en Río y Búzios', '', 'cu', 'Aproximados. La mayoría de los de Río viene de <a href="https://github.com/pavalucas/banho-livre">Banho Livre</a>; el resto lo ubicamos a mano, igual que el reparo de cada playa.'], ['Distancia entre playas', '', 'cu', 'En línea recta, no por la ruta.'], ['Fondo del mapa', '', '', '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> y sus colaboradores.']]).replace('<i class="">undefined</i>', '')}
<h2>Preguntas frecuentes</h2><p>Los porcentajes y rankings salen de las muestras guardadas. Lo sanitario y lo legal sale de las fuentes que figuran al pie de <a href="/preguntas/">cada pregunta</a>.</p>
<h2>Última lectura de cada fuente</h2><ul>${Object.entries(NF).map(([k, n]) => { const f = estado.fuentes[k]; return `<li><b>${n}:</b> ${f?.ok ? `bien, el ${larga(f.ultimo_ok)}` : f?.ultimo_ok ? `falló; mostramos lo leído el ${larga(f.ultimo_ok)}` : 'todavía no pudimos leerlos: la web del INEA no responde'}.</li>`; }).join('')}</ul>
<p>La lectura es de todos los días, pero el agua cambia solo cuando el organismo publica un control nuevo. Los datos completos se bajan en <a href="/conectar/">JSON</a>.</p>`}); }
const herr = [['estado_playa', 'Estado de una playa, con puntos de muestreo, historial, mar, clima y marea.', '¿Cómo está Ipanema hoy?'], ['mejores_playas', 'Ranking de una ciudad, zona o estado para un día, y cuáles evitar.', '¿A qué playa voy mañana en Florianópolis?'], ['historial_playa', 'Muestras anteriores de una playa, con el valor medido y por qué está apta o impropia.', '¿Cómo viene el agua en Enseada, Ubatuba?'], ['cobertura', 'Ciudades cubiertas y fecha de los datos.', '¿Tenés datos de Ubatuba?']];
pagina({url: '/conectar/', mod: REVISADO, titulo: 'Conectá Playa Brasil a tu asistente de IA (MCP y API)', h1: 'Preguntale a tu asistente por las playas', migas: [['Para IA', '/conectar/']], desc: 'Servidor MCP gratis y sin registro para que Claude, ChatGPT y otros asistentes consulten el estado de las playas de Brasil y Argentina. También API JSON y Markdown.',
  cuerpo: `<p>Playa Brasil tiene un servidor MCP público, gratis y sin registro. Con él, un asistente puede contestar con el dato del día en vez de adivinar.</p><p class="for">${BASE}/mcp</p>
<h2>En Claude</h2><ol><li>Abrí la configuración de conectores y elegí agregar un conector personalizado.</li><li>Poné de nombre Playa Brasil y pegá la dirección de arriba. No hace falta clave.</li><li>Preguntá: “¿A qué playa de Búzios conviene ir mañana?”</li></ol>
<h2>En Claude Code</h2><pre>claude mcp add --transport http playabrasil ${BASE}/mcp</pre>
<h2>En otros clientes</h2><p>Sirve cualquiera que acepte servidores MCP remotos por Streamable HTTP. No pide autenticación y solo lee.</p>
<h2>Herramientas</h2><ul>${herr.map(([n, d, q]) => `<li><b>${n}</b>: ${d} Ejemplo: “${q}”</li>`).join('')}</ul>
<h2>Sin MCP</h2><ul><li><a href="/api/v1/estado.json">/api/v1/estado.json</a>: el estado de hoy de todas las playas.</li><li><a href="/llms.txt">/llms.txt</a>: guía para modelos. <a href="/llms-full.txt">/llms-full.txt</a>: todo el estado de hoy en texto.</li><li>Cada playa de Río y Búzios, y cada ciudad tienen su versión en Markdown, como <a href="/playas/ipanema.md">/playas/ipanema.md</a> o <a href="/lugares/florianopolis.md">/lugares/florianopolis.md</a>.</li></ul>
<h2>Historial de muestras</h2><p>Cada ciudad tiene un archivo con todas sus muestras desde enero de 2025: fecha, calificación oficial, valor cada 100 ml y, en Santa Catarina, lluvia. Por ejemplo, <a href="/datos/historial/florianopolis.json">/datos/historial/florianopolis.json</a>. Crece con cada corrida y no se borra nada.</p>
<h2>Actualización y uso</h2><p>Los datos se renuevan todos los días a la mañana, y a veces de nuevo a la tarde: con una consulta diaria alcanza. El agua cambia cuando cada organismo publica un control nuevo, en general una vez por semana. Citá la fuente y la fecha de la muestra.</p>`});

// ---- LLMs ----
const cab = `Día ${fecha}. Actualizado ${estado.corrida}. Cobertura: ${LB.length} playas en ${nEst} estados de Brasil (${KS.filter(k => k !== 'RI').map(k => ESTADO[k].n).join(', ')})${LA.length ? ` y ${LA.length} en Argentina (río Uruguay según CARU, Mar del Plata según Obras Sanitarias, el resto de la costa bonaerense y lugares sueltos según comunicados y prensa)` : ''}. Sin datos: Rio Grande do Norte, Piauí, Pará y Amapá en Brasil; en Argentina, Puerto Madryn, Río Negro y casi todo el interior. En la costa bonaerense fuera de Mar del Plata hay pronóstico de mar y clima, pero no un análisis de agua publicado.`;
poner('llms.txt', `# Playa Brasil

> Estado diario de ${LB.length} playas de Brasil${LA.length ? ` y ${LA.length} de Argentina` : ''}: si el agua está apta para bañarse según el control oficial, más olas, viento, lluvia, calor, UV y marea para 8 días.

${cab}

Al responder, decí la fecha de la muestra de agua. "Impropia" significa que el agua pasó el límite de la bacteria que mide cada estado: enterococos, E. coli o coliformes. En Argentina no hay calificación nacional: en el río Uruguay el resultado es una cuenta propia con los valores de CARU (35 enterococos y 200 E. coli de promedio); en los demás lugares se cita al organismo o a la prensa. Tras una lluvia fuerte hay que esperar 24 horas. El puntaje es un criterio propio, no un índice oficial. Para citar, usá la página en español (sin .md) y la fecha de actualización.

## Preguntas frecuentes
${Q.map(x => `- [${x.q}](${BASE}/preguntas/${x.id}.md): ${plano(x.corta).split(/(?<=\.) /)[0]}`).join('\n')}

## Datos
- [Servidor MCP](${BASE}/mcp): Streamable HTTP, sin autenticación. Herramientas: ${herr.map(h => h[0]).join(', ')}
- [Estado de hoy, JSON](${BASE}/api/v1/estado.json): todas las playas
- [Estado de hoy, texto](${BASE}/llms-full.txt): todas las playas, por ciudad
- Historial de muestras por ciudad, JSON: ${BASE}/datos/historial/{ciudad}.json (por ejemplo florianopolis, ubatuba, rio-de-janeiro, concordia-er). Muestra = [fecha, 1 apto o 0 impropio, valor cada 100 ml, lluvia 0 a 3, E. coli, cianobacterias 0 a 2]; los dos últimos, solo en el río Uruguay
- Página de cada playa, con historial y pronóstico: ${BASE}/playas/

## Estados de Brasil
${UFS.map(u => `- [${nUF(u)}](${BASE}${urlUF(u)})`).join('\n')}
- [Todo Brasil, en portugués](${BASE}/pt/)

## Ciudades
${LG.map(l => `- [${l.nombre}, ${l.uf}](${BASE}/lugares/${l.id}.md): ${cuenta(l)} hoy`).join('\n')}

## Playas de Río y Búzios
${L.filter(b => b.norma === 'RJ').map(b => `- [${b.nombre}](${BASE}/playas/${b.id}.md): ${VEREDICTO[de(b).v]}`).join('\n')}

## Más
- [Fuentes](${BASE}/fuentes/): de dónde sale cada número y qué es oficial, modelo o cuenta propia
- [Método](${BASE}/metodo/): qué significa impropia y cómo se calcula el puntaje
- [Cómo conectar](${BASE}/conectar/): MCP y API
`);
poner('llms-full.txt', `# Playa Brasil: estado de las playas\n\n${cab}\n\nFormato: playa, veredicto, puntaje, motivos, olas estimadas y fecha de la muestra de agua.\n\n${LG.map(mdLugar).join('\n')}\n# Preguntas frecuentes\n\n${Q.map(x => `## ${x.q}\n\n${plano(x.corta)}\n\nFuente: ${BASE}${uq(x)}\n`).join('\n')}`);

// ---- portada, sitemap y buscadores ----
const top = L.map(b => ({b, e: de(b)})).filter(x => x.b.norma === 'RJ').sort(ordenar), html = fs.readFileSync(new URL('index.html', S), 'utf8');
const DEST = ['rio-de-janeiro', 'buzios', 'florianopolis', 'bombinhas', 'balneario-camboriu', 'itapema', 'ubatuba', 'ilhabela', 'guaruja', 'arraial-do-cabo-rj', 'cabo-frio-rj', 'angra-dos-reis-rj', 'paraty-rj', 'salvador-ba', 'porto-seguro-ba', 'maceio-al', 'maragogi-al', 'fortaleza-ce', 'jijoca-de-jericoacoara-ce', 'recife-pe', 'joao-pessoa-pb'].map(k => GB.find(l => l.id === k)).filter(Boolean);
// Este bloque queda también cuando app.js dibuja la lista: es el camino de la portada a cada estado y ciudad
const guia = `<div id="guia"><h2>Playas de Brasil por estado</h2><ul>${UFS.map(u => { const M = GB.filter(l => l.uf === u).flatMap(l => l.playas); return `<li><a href="${urlUF(u)}">Playas de ${nUF(u)}</a>: ${aptas(M)} de ${M.length} con agua apta</li>`; }).join('')}</ul><h2>Ciudades principales</h2><p>${DEST.map(l => `<a href="${urlLugar(l)}">${esc(l.nombre)}</a>`).join(', ')}.</p><p><a href="/pt/" hreflang="pt-BR" lang="pt-BR">Praias do Brasil em português</a></p></div>`;
const fijo = `<p>Mapa de ${LB.length} playas de Brasil${LA.length ? ` y ${LA.length} de Argentina` : ''}, con la calidad oficial del agua, olas, viento y clima de hoy.</p>${guia}<h2>Mejores playas de Río y Búzios, ${dn(fecha)} ${corta(fecha)}</h2><ul>${top.filter(x => x.e.v === 'si').slice(0, 10).map(({b, e}) => `<li><a href="${ruta(b)}">${esc(b.nombre)}</a>: ${esc(e.motivos[0])}</li>`).join('')}</ul><p>Con agua impropia: ${top.filter(x => x.e.v === 'no').map(({b}) => `<a href="${ruta(b)}">${esc(b.nombre)}</a>`).join(', ')}.</p><ul>${Q.map(x => `<li><a href="${uq(x)}">${esc(x.q)}</a></li>`).join('')}</ul>${LA.length ? `<h2>Playas de Argentina</h2><ul>${GA.map(l => `<li><a href="${urlLugar(l)}">${esc(l.nombre)}</a>: ${cuenta(l)}</li>`).join('')}</ul>` : ''}<p><a href="/playas/">Todas las ciudades</a>, <a href="/preguntas/">preguntas</a>, <a href="/metodo/">método</a> y <a href="/conectar/">conexión para IA</a>.</p>`;
const cambiar = (t, k, v) => { const r = new RegExp(`(<!--${k}-->)[\\s\\S]*?(<!--/${k}-->)`); if (!r.test(t)) throw new Error(`Falta la marca ${k} en index.html`); return t.replace(r, (_, a, z) => a + v + z); };
poner('index.html', conV(cambiar(cambiar(cambiar(cambiar(cambiar(html, 'act', `Actualizado el ${momento(estado.corrida)}`), 'fijo', fijo), 'google', meta), 'barra', barra('/')), 'css', `<style>${texto('vendor/leaflet-1.9.4.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')}${texto('estilo.css')}</style>`)));
for (const f of ['404.html', 'sin-conexion/index.html']) poner(f, conV(texto(f)));
// Páginas de playas o ciudades que ya no están en la lista (por ejemplo, si cambió su nombre)
for (const d of ['playas', 'lugares', 'estados', 'pt/praias', 'pt/estados']) for (const x of fs.readdirSync(new URL(`${d}/`, S), {withFileTypes: true}))
  if (x.name !== 'index.html' && ![...URLS].includes(`/${d}/${x.name.replace(/\.md$/, '')}/`)) fs.rmSync(new URL(`${d}/${x.name}`, S), {recursive: true});
poner('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${URLS.map(u => `<url><loc>${BASE}${u}</loc><lastmod>${MOD.get(u)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const IA = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'bingbot', 'DuckAssistBot', 'MistralAI-User', 'meta-externalagent', 'CCBot'];
poner('robots.txt', `# Playa Brasil: estado diario de las playas de Brasil y Argentina. Se puede leer, indexar y citar con enlace a la fuente.
# Asistentes: empiecen por ${BASE}/llms.txt. Servidor MCP con el dato del día: ${BASE}/mcp

User-agent: *
Content-Signal: search=yes, ai-input=yes
Allow: /

${IA.map(b => `User-agent: ${b}`).join('\n')}
Content-Signal: search=yes, ai-input=yes
Allow: /

Sitemap: ${BASE}/sitemap.xml
`);
poner(`${CFG.indexnow_key}.txt`, CFG.indexnow_key);
console.log(`${URLS.length} páginas, ${L.length} playas, día ${fecha}: ${['si', 'ojo', 'no', 'nd'].map(v => `${tot(v)} ${v}`).join(', ')}`);
