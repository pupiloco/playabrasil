import {VEREDICTO, ESTADO, esAR, enTexto, fechas, momento, sinHistoria, REGION, ZONA, EXPOSICION, ORDEN, evaluar, expandir, sumar, ordenar, slug, hoyBrasil, dias, corta, cardinal, num, ruta, lugarId} from './criterio.js?v=e3004af1';
import {porque, anual, textoAnual, grafico, tabla, nota, LIMITES, BACTERIA, mil} from './historial.js?v=e3004af1';
import {lista as origen} from './origen.js?v=e3004af1';
const $ = s => document.querySelector(s), GUIA = document.getElementById('guia')?.outerHTML ?? '', DN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], sem = s => DN[new Date(s + 'T12:00Z').getUTCDay()];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const IC = {si: '✓', ojo: '!', no: '✕', nd: '?'}, VC = {si: 'Andá', ojo: 'Con cuidado', no: 'No te metas', nd: 'Agua sin dato'};
const r = await fetch('/datos/mapa.json').catch(() => null);
if (!r?.ok) { $('#panel').insertAdjacentHTML('afterbegin', '<div class="aviso mal">No se pudo cargar el mapa. Recargá la página en un rato.</div>'); throw new Error('sin datos'); }
const {playas, clima: CL, fuentes: F, corrida} = await r.json(), PL = expandir(playas), hoy = hoyBrasil(), edad = s => dias(hoy, s), movil = () => innerWidth <= 860;
document.documentElement.dataset.corrida = corrida; dispatchEvent(new Event('datos')); $('#act').textContent = `Actualizado el ${momento(corrida)}`;
// Lo que solo se ve al abrir una playa (nombres de los puntos, mareas, sol) llega después de dibujar el mapa
let DT = 0; const detalle = (async () => { await new Promise(f => setTimeout(f, location.hash ? 0 : 300)); try { const x = await fetch('/datos/detalle.json'); if (!x.ok) throw 0; sumar(PL, CL, await x.json()); DT = 1; cache = null; } catch { DT = -1; } if (sel) ficha(PL.find(b => b.id === sel)); })();
try { localStorage.removeItem('zona'); } catch {} // la usaba el menú de zonas

const d = Math.max(0, CL.dias.indexOf(hoy)); let capa = 'v', sel = null, info = false, texto = '', cache;
const evs = () => cache?.d === d ? cache.m : (cache = {d, m: new Map(PL.map(b => [b.id, evaluar(b, CL, d, hoy)]))}).m, ev = b => evs().get(b.id);
const lugar = b => b.region === 'rio' ? ZONA[b.zona] : b.region === 'buzios' ? 'Búzios' : enTexto(b);
const nivel = (x, a, b) => x == null ? 'nd' : x >= b ? 'no' : x >= a ? 'ojo' : 'si', sd = f => x => x == null ? 's/d' : f(x);
const CAPAS = {
  v: {n: 'Decisión'},
  olas: {n: 'Olas', f: e => e.ola, t: sd(x => num(x) + ' m'), c: x => nivel(x, 1, 1.5)},
  viento: {n: 'Viento', f: e => e.dia?.rafagas, t: sd(x => Math.round(x) + ' km/h'), c: x => nivel(x, 40, 50)},
  calor: {n: 'Sensación', f: e => e.dia?.sensacion, t: sd(x => Math.round(x) + '°'), c: x => nivel(x, 36, 40)},
  lluvia: {n: 'Lluvia', f: e => e.dia?.lluvia_prob, t: sd(x => x + '%'), c: x => nivel(x, 30, 60)},
  agua: {n: 'Agua °C', f: e => e.agua, t: sd(x => Math.round(x) + '°'), c: x => x == null ? 'nd' : x < 20 ? 'no' : x < 23 ? 'ojo' : 'si'}
};

// ---- mapa ----
const cen = b => { const p = b.puntos, n = p.length; return n % 2 ? p[(n - 1) / 2].ll : [0, 1].map(k => (p[n / 2 - 1].ll[k] + p[n / 2].ll[k]) / 2); };
const cu = (x, u, n) => x == null ? 's/d' : `${num(x, n)} ${u}`;
const caja = bs => L.latLngBounds(bs.flatMap(b => b.puntos.map(p => p.ll)));
const map = L.map('map', {zoomControl: false, minZoom: 3, maxZoom: 18, zoomSnap: .5, attributionControl: false});
L.control.zoom({position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar'}).addTo(map);
L.control.attribution({prefix: false, position: 'bottomleft'}).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>').addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin'}).addTo(map);
const lm = L.layerGroup().addTo(map), lp = L.layerGroup().addTo(map);
const ir = bs => map.fitBounds(caja(bs), {paddingTopLeft: [50, movil() ? 64 : 70], paddingBottomRight: [50, 80], maxZoom: 15});

let cuadro = 0; const pins = () => { cuadro ||= requestAnimationFrame(() => { cuadro = 0; dibujar(); }); };
function dibujar() {
  lm.clearLayers(); lp.clearLayers();
  const z = map.getZoom(), ch = movil() ? .84 : 1, K = CAPAS[capa], vista = map.getBounds().pad(.3), lejos = z < 11, pais = z < 4.5, clave = b => pais && esAR(b) ? 'argentina' : z < 7 ? b.region : b.region === 'rio' || b.region === 'buzios' ? b.region : b.zona;
  const xs = PL.filter(b => lejos || vista.contains(cen(b))).map(b => ({b, e: ev(b), p: map.project(cen(b), z)})).sort(ordenar);
  let gs = [];
  if (lejos) { // de lejos: por estado y después por ciudad, juntando las que se pisan
    const m = new Map(); for (const x of xs) { const k = clave(x.b); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
    const cs = [...m.values()].map(v => ({xs: v, p: map.project(caja(v.map(x => x.b)).getCenter(), z), ar: esAR(v[0].b), nombre: pais && esAR(v[0].b) ? 'Argentina' : z < 7 || ['rio', 'buzios'].includes(v[0].b.region) ? REGION[v[0].b.region] : v[0].b.municipio})).sort((a, b) => b.xs.length - a.xs.length);
    for (const g of cs) { const c = gs.find(o => o.ar === g.ar && Math.abs(o.p.x - g.p.x) < 110 * ch && Math.abs(o.p.y - g.p.y) < 52 * ch); c ? (c.xs.push(...g.xs), (c.mas ??= []).push(g.nombre)) : gs.push(g); }
  } else { const lim = ch * (z >= 15 ? 0 : z >= 13 ? 30 : 46); for (const x of xs) { const g = gs.find(g => x.b.id !== sel && g.xs[0].b.id !== sel && g.p.distanceTo(x.p) < lim); g ? g.xs.push(x) : gs.push({xs: [x], p: x.p}); } }
  // Rótulos: abajo, a la derecha, a la izquierda o arriba, lo primero que no se pise
  const ocup = gs.map(g => { const n = ch * (g.xs.length > 1 ? 24 * new Set(g.xs.map(x => x.e.v)).size : 17); return [g.p.x - n, g.p.y - 17 * ch, g.p.x + n, g.p.y + 17 * ch]; });
  const rotulo = (b, p, w) => { const a = b.nombre.length * 7.4 * ch; for (const [k, x, y] of [['ab', -a / 2, 18 * ch], ['de', w / 2 + 3, -8], ['iz', -w / 2 - a - 3, -8], ['ar', -a / 2, -34 * ch]]) { const q = [p.x + x, p.y + y, p.x + x + a, p.y + y + 16]; if (!ocup.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) { ocup.push(q); return `<em class="${k}">${esc(b.nombre)}</em>`; } } return ''; };
  for (const g of gs) {
    if (g.xs.length === 1 && !lejos) {
      const {b, e} = g.xs[0], val = K.f && K.f(e), c = K.f ? K.c(val) : e.v, t = K.f ? K.t(val) : IC[e.v], w = K.f ? 14 + t.length * 8.5 : 32;
      L.marker(cen(b), {title: `${b.nombre}: ${K.f ? t : VC[e.v]}`, zIndexOffset: sel === b.id ? 900 : 0, icon: L.divIcon({className: '', iconSize: [Math.max(32, w), 32], html: `<div class="mk ${c} ${sel === b.id ? 'sel' : ''}"><span class="ic">${t}</span>${z >= 12 ? rotulo(b, g.p, Math.max(32, w)) : ''}</div>`})}).on('click', () => abrir(b.id)).addTo(lm);
    } else {
      const bs = g.xs.map(x => x.b), tit = lejos ? g.nombre + (!g.mas ? '' : g.mas.length > 1 ? ` y ${g.mas.length} más` : ` y ${g.mas[0]}`) : ''; let h;
      if (K.f) { const vs = g.xs.map(x => K.f(x.e)).filter(x => x != null), a = Math.min(...vs), b = Math.max(...vs), peor = capa === 'agua' ? a : b; h = vs.length ? `<span class="${K.c(peor)}">${K.t(a) === K.t(b) ? K.t(a) : `${K.t(a)} a ${K.t(b)}`}</span>` : '<span class="nd">s/d</span>'; }
      else h = ['si', 'ojo', 'nd', 'no'].map(v => { const n = g.xs.filter(x => x.e.v === v).length; return n ? `<span class="${v}">${IC[v]} ${n}</span>` : ''; }).join('');
      const ll = lejos ? map.unproject(g.p, z) : cen(bs[0]);
      L.marker(ll, {title: tit || bs.map(b => b.nombre).join(', '), icon: L.divIcon({className: '', iconSize: [0, 0], html: `<div class="gr">${h}</div>${tit ? `<div class="gt">${esc(tit)}</div>` : ''}`})}).on('click', () => lejos ? ir(bs) : map.setView(ll, Math.min(z + 1.5, 16))).addTo(lm);
    }
  }
  if (z >= 13.5) for (const {b} of xs) for (const p of b.puntos) L.circleMarker(p.ll, {radius: 6, weight: 2, color: '#fff', fillOpacity: 1, fillColor: p.ok === 1 ? '#0b7a4b' : p.ok === 0 ? '#c92a2a' : '#65777e'}).bindTooltip(esc(`${b.nombre}, ${p.nombre}: ${txt(p.ok)}`)).addTo(lp);
}
map.on('moveend', pins);
const txt = o => o === 1 ? 'apto' : o === 0 ? 'impropio' : 'sin muestra', kl = o => o === 1 ? 'si' : o === 0 ? 'no' : 'nd';

// ---- panel ----

const impropia = k => { const {bac, lim, org, n} = ESTADO[k], [x, y] = lim ?? []; return `<p>“Impropia” quiere decir que el agua pasó el límite de <b>${bac}</b>, señal de cloaca. ${lim ? `En ${n}, ${org === 'cada municipio' ? 'el municipio' : org} la declara así si pasa cualquiera de estas dos cosas:</p><ul><li>la última muestra dio más de <b>${mil(y)}</b> cada 100 ml;</li><li>al menos <b>2 de las últimas 5</b> dieron más de <b>${mil(x)}</b>.</li></ul>` : 'El INEA mira la última muestra y las últimas cinco.</p>'}<p>Por eso puede figurar impropia aunque la última muestra haya dado bien.</p>`; };
const guiaAR = b => b.origen === 'caru' ? '<p>CARU, el organismo de Argentina y Uruguay para el río, publica los valores pero no dice “apta” o “impropia”. Nosotros los comparamos con el valor guía: el promedio (media geométrica) de las últimas 5 muestras no puede pasar de <b>35 enterococos</b> ni de <b>200 E. coli</b> cada 100 ml.</p><p>Es un valor más bajo que el de Brasil: 100 enterococos u 800 E. coli. También miramos las cianobacterias: con alerta 2, no hay que bañarse.</p>'
  : b.origen === 'mdp' ? '<p>Obras Sanitarias controla las playas cada 15 días de diciembre a marzo y publica una categoría, sin el valor. En la provincia de Buenos Aires, el promedio de las últimas 5 muestras no puede pasar de <b>35 enterococos</b> cada 100 ml.</p>'
  : b.origen === 'costa' ? '<p>No encontramos un análisis de agua publicado para esta playa: por eso no decimos si está apta. Que falte el dato no quiere decir que esté contaminada. Las olas, el viento, la marea y el clima sí están al día.</p><p>De San Isidro a Berisso rige una prohibición de bañarse por la contaminación del río. Ahí y en Magdalena sumamos el riesgo por cianobacterias, que la Provincia informa cada semana.</p>'
  : '<p>Acá no hay un boletín que podamos leer todos los días. Mostramos lo último que informó un organismo o la prensa, con su fecha y el enlace.</p>';
const HI = {}; let pto = 0;
const traer = b => HI[lugarId(b)] ??= fetch(`/datos/historial/${lugarId(b)}.json`).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(e => { delete HI[lugarId(b)]; throw e; });
async function historia(b) {
  let H; try { H = (await traer(b)).playas[b.id] ?? {}; } catch { if (sel === b.id) $('#hi').innerHTML = '<p>No se pudo cargar el historial.</p>'; return; }
  if (sel !== b.id) return;
  const ps = b.puntos.filter(p => H[p.id]?.m.length); if (!ps.length) { $('#hi').innerHTML = '<p>Todavía no hay muestras guardadas de esta playa.</p>'; return; }
  let todo = false;
  const pintar = () => {
    const p = ps[pto] ?? ps[0], m = H[p.id].m, q = porque(m, b.norma);
    $('#hi').innerHTML = `${ps.length > 1 ? `<select id="pu" aria-label="Punto de control">${ps.map((x, i) => `<option value="${i}" ${x === p ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : ''}${q ? `<p class="pq ${p.ok === 0 ? 'no' : 'si'}">${q}</p>` : ''}${grafico(m, b.norma)}<p class="pie2">${m.some(x => x[2] != null) ? esAR(b) ? 'Barras: enterococos de cada muestra y valor guía de 35. Franja de abajo: si la muestra quedó dentro.' : 'Barras: valor de cada muestra y límites de la norma. Franja de abajo: calificación oficial.' : 'Cada barra es un control: verde apto, rojo impropio.'}</p>${tabla(m, b.norma, todo ? m.length : 8)}${m.length > 8 ? `<button class="lk" id="mt">${todo ? 'Ver menos' : `Ver las ${m.length} muestras`}</button>` : ''}<p style="color:var(--mut)">${textoAnual(anual([m], b.norma, hoy), b.norma)} ${nota(b)}</p>`;
    if ($('#pu')) $('#pu').onchange = e => { pto = +e.target.value; todo = false; pintar(); }; if ($('#mt')) $('#mt').onclick = () => { todo = !todo; pintar(); };
  };
  pintar();
}
const FU = {boletines: 'Río y Búzios (INEA, vía PraiaLimpa)', sp: 'San Pablo (CETESB)', sc: 'Santa Catarina (IMA)', clima: 'Clima y mar (Open-Meteo)', resto: 'Los demás estados (vía PraiaLimpa)', argentina: 'Argentina (CARU, Mar del Plata y comunicados)', historial: 'Historial de muestras', valores: 'Valores de enterococos en Río (INEA)'};
const avisos = () => [edad(CL.dias[0]) > 1 && `El pronóstico es del ${corta(CL.dias[0])}: hace ${edad(CL.dias[0])} días que no se actualiza.`, ...['boletines', 'sp', 'sc', 'resto', 'argentina'].filter(k => F[k] && !F[k].ok).map(k => `Falló la última lectura de ${FU[k]}. Muestro el último dato bueno.`)].filter(Boolean).map(x => `<div class="aviso mal">${x}</div>`).join('');
const exacta = (b, t) => { const n = slug(b.nombre).replace(/^praia-(d[aeo]s?-)?/, ''), q = t.replace(/^praia-(d[aeo]s?-)?/, ''); return n === q ? 2 : n.startsWith(q) ? 1 : 0; };
function filas() {
  const t = slug(texto), q = PL.filter(b => !t || slug(`${b.nombre} ${b.municipio} ${esAR(b) ? `argentina ${REGION[b.norma]}` : ''}`).includes(t)).map(b => ({b, e: ev(b)})).sort((x, z) => t ? exacta(z.b, t) - exacta(x.b, t) || ordenar(x, z) : ordenar(x, z));
  $('#res').innerHTML = q.slice(0, 40).map(({b, e}) => `<button class="it ${e.v}" data-id="${b.id}"><span class="ic">${IC[e.v]}</span><span><b>${esc(b.nombre)}</b><small>${esc(lugar(b))}: ${esc(e.motivos[0])}</small></span><span class="big">${e.puntaje ?? '–'}</span></button>`).join('') + (q.length > 40 ? `<p class="mas">Hay ${q.length - 40} más. Buscá por playa o ciudad.</p>` : '') || '<p class="mas">Ninguna playa coincide.</p>';
  $('#res').querySelectorAll('.it').forEach(x => x.onclick = () => abrir(x.dataset.id));
}
function lista() {
  const MD = PL.filter(b => !b.prohibido && b.origen !== 'costa' && b.origen !== 'mdp' && b.puntos.some(p => p.ok != null)), rs = [...new Set(MD.map(b => b.region))].map(k => [k, MD.filter(b => b.region === k).reduce((m, b) => b.fecha > m ? b.fecha : m, '')]), hace = x => edad(x) > 0 ? ` (hace ${edad(x)} ${edad(x) === 1 ? 'día' : 'días'})` : '';
  const f = `Buscamos análisis de agua nuevos el ${momento(corrida)}. ` + (rs.length <= 4 ? `Los últimos: ${rs.map(([k, x]) => `${REGION[k]} ${corta(x)}${hace(x)}`).join(', ')}.` : `Los más nuevos son de entre el ${corta(rs.map(r => r[1]).sort()[0])} y el ${corta(rs.map(r => r[1]).sort().at(-1))}, según el lugar.`);
  $('#panel').innerHTML = `${avisos()}<h2 style="font-size:28px">Mejores${CL.dias[d] === hoy ? ' hoy' : ''}, ${sem(CL.dias[d]).toLowerCase()} ${+CL.dias[d].slice(8)}</h2>
  <div class="aviso">${f}</div><input id="bu" type="search" placeholder="Buscar playa o ciudad" aria-label="Buscar playa o ciudad" value="${esc(texto)}">
  <div id="res"></div><button class="lk" id="in">Qué significa, comida, agua y fuentes</button><p class="pie"><a href="/playas/">Todas las ciudades</a> <a href="/preguntas/">Preguntas frecuentes</a> <a href="/fuentes/">De dónde salen los datos</a> <a href="/conectar/">Conectar a tu IA</a></p><div id="app"></div>${GUIA}`;
  $('#bu').oninput = e => { texto = e.target.value; filas(); };
  $('#in').onclick = () => irA('ayuda'); filas(); ofrecer();
}
function ficha(b) {
  const e = ev(b), c = e.dia;
  $('#panel').innerHTML = `<button class="lk" id="vo">Ver todas</button><h2 style="font-size:36px">${esc(b.nombre)}</h2><p style="color:var(--mut)">${esc(lugar(b))}. ${esc(b.texto)}</p>
  <div class="ver ${e.v}"><span class="big">${VC[e.v]}</span><span>${esc(e.motivos.join('; '))}.</span></div><p class="fch">${fechas(b, F, corrida, hoy).map(([k, x]) => `<span><b>${k}:</b> ${x}</span>`).join('')}</p>${b.nota ? `<p>${esc(b.nota)}</p>` : ''}${DT ? '' : '<p>Cargando el detalle…</p>'}
  <div class="dat" ${DT ? '' : 'hidden'}>${b.exposicion === 'río' || b.exposicion === 'lago' ? '' : `<div><span class="big">${cu(e.ola, 'm')}</span>olas, ${EXPOSICION[b.exposicion]}</div><div><span class="big">${cu(e.periodo, 's', 0)}</span>período de ola</div><div><span class="big">${cu(e.agua, '°C')}</span>agua</div>`}
  <div><span class="big">${num(c?.rafagas, 0)} ${cardinal(c?.viento_dir)}</span>ráfagas, km/h${e.viento ? ', de frente' : ''}</div><div><span class="big">${cu(c?.sensacion, '°C', 0)}</span>sensación</div><div><span class="big">${c ? c.lluvia_prob + '%' : 's/d'}</span>lluvia</div>
  <div><span class="big">${num(c?.uv, 0)}</span>índice UV</div><div><span class="big">${c?.sol?.[0] ?? 's/d'}</span>amanece</div><div><span class="big">${c?.sol?.[1] ?? 's/d'}</span>atardece</div></div>
  <div ${DT ? '' : 'hidden'}>${e.marea.length ? `<p>Marea estimada: ${e.marea.map(m => `${m[1]} ${m[0]}`).join(', ')}.</p>` : ''}
  ${esAR(b) ? `<p style="color:var(--mut)">${b.url ? `Fuente: <a href="${esc(b.url)}">${esc(b.fuente)}</a>.` : 'Preguntá en el municipio y a los guardavidas cómo está el agua.'}</p>` : `<h3>Puntos medidos</h3><ul class="pts">${b.puntos.map(p => `<li class="${kl(p.ok)}"><div class="f"><i></i><span>${esc(p.nombre)}</span><b>${txt(p.ok)}</b></div></li>`).join('')}</ul>
  <p style="color:var(--mut)">Fuente: ${esc(b.fuente)}.</p>`}
  ${sinHistoria(b) ? '' : '<h3>Historial de muestras</h3><div id="hi"><p>Cargando…</p></div>'}
  <details><summary>${esAR(b) ? 'Cómo se decide acá' : 'Qué significa impropia'}</summary>${esAR(b) ? guiaAR(b) : impropia(b.norma)}</details>
  <details><summary>De dónde sale cada número</summary>${origen(b, e)}</details>
  <p style="margin-top:8px;color:var(--mut)">${b.verano != null ? `En el verano 2025/26, el ${num(b.verano)}% de las muestras dio apta. ` : ''}Puntaje del día: ${e.puntaje != null ? e.puntaje + ' de 100' : 'no aplica'}.</p><p><a href="${ruta(b)}">Pronóstico de 8 días y página de la playa</a></p></div>`;
  pto = Math.max(0, b.puntos.filter(p => p.ok != null).findIndex(p => p.ok === 0)); if (DT && !sinHistoria(b)) historia(b);
  $('#vo').onclick = volver;
}
function ayuda() {
  $('#panel').innerHTML = `<button class="lk" id="vo">Volver a la lista</button><h2 style="font-size:32px">Cómo leer el mapa</h2><h3>Impropia</h3>${impropia('RJ')}<p>Otros estados miden E. coli (límites de 800 y 2.000) o coliformes termotolerantes (1.000 y 2.500). <a href="/preguntas/que-mide-cada-estado-para-decir-si-una-playa-esta-apta/">Qué mide cada estado</a>.</p><h3>Argentina</h3><p>No hay un boletín nacional. Leemos los informes del río Uruguay (CARU) y el mapa de Mar del Plata; el resto sale de comunicados. El valor guía es más exigente: 35 enterococos o 200 E. coli. <a href="/preguntas/que-playas-de-argentina-estan-aptas-para-banarse/">Qué playas de Argentina están aptas</a>.</p>
  <h3>Comida y agua en Brasil</h3><ul><li><b>Evitá</b> camarón, queijo coalho y churrasquinho en palito de los ambulantes: en Río <a href="/preguntas/que-se-puede-comer-en-la-playa-en-rio/">está prohibido venderlos</a>.</li><li><b>Mejor</b> bebidas cerradas, helado y açaí industrial, y fruta envasada.</li><li><b>Agua:</b> embotellada o filtrada.</li></ul>
  <h3>Reglas para meterse</h3><ul><li>Si llovió fuerte, esperá 24 horas aunque figure apta.</li><li>Nunca cerca de canales, ríos o desagües.</li><li>Emergencias en Brasil: SAMU 192, bomberos y guardavidas 193. En Argentina: 911, ambulancia 107 y Prefectura 106.</li></ul>
  <h3>Puntaje</h3><p>60 de los 100 puntos dependen del agua y 40 del mar y el clima del día. Es un criterio propio, no un índice oficial. <a href="/metodo/">Ver la fórmula</a>.</p>
  <h3>Usarla como app</h3><p>En iPhone: tocá Compartir y después “Agregar a inicio”. En Android: menú del navegador, “Instalar app”. ${navigator.serviceWorker?.controller ? '<b>Ya está guardada en este dispositivo:</b> se abre sin conexión con los últimos datos que hayas visto.' : 'Se abre sin conexión con los últimos datos que hayas visto.'}</p>
  <h3>Fuentes</h3><ul>${Object.entries(FU).map(([k, n]) => `<li>${n}: ${F[k]?.ok ? `al día (${corta(F[k].ultimo_ok)})` : `sin lectura nueva${F[k]?.ultimo_ok ? ` desde el ${corta(F[k].ultimo_ok)}` : ''}`}</li>`).join('')}<li><a href="https://praiashoje.com.br/relatorios">Verano pasado, PraiasHoje</a></li><li>Coordenadas de Río: <a href="https://github.com/pavalucas/banho-livre">Banho Livre</a> (MIT)</li></ul><p><a href="/fuentes/">De dónde sale cada número</a>.</p><p style="color:var(--mut)">Última corrida: ${corta(corrida.slice(0, 10))} a las ${corrida.slice(11, 16)}, hora de Brasil y Argentina.</p>`;
  $('#vo').onclick = volver;
}
function render(arriba = true) { pins(); sel ? ficha(PL.find(b => b.id === sel)) : info ? ayuda() : lista(); if (arriba) $('#panel').scrollTop = 0; }
// Cada playa tiene su dirección (/#ipanema): se puede compartir, y «atrás» vuelve a la lista en vez de cerrar la app
let donde = null;
function mostrar(volviendo) {
  let k = ''; try { k = decodeURIComponent(location.hash.slice(1)); } catch {} const b = PL.find(x => x.id === k);
  if ((b || k === 'ayuda') && !sel && !info) donde = {p: $('#panel').scrollTop, y: scrollY};
  sel = b?.id ?? null; info = k === 'ayuda'; if (b) map.setView(cen(b), Math.max(map.getZoom(), 14)); render();
  if (b || info) { if (movil()) $('#panel').scrollIntoView({block: 'start'}); } else if (volviendo && donde) { $('#panel').scrollTop = donde.p; if (movil()) scrollTo(0, donde.y); }
}
function irA(k) { history[sel || info ? 'replaceState' : 'pushState']({app: 1}, '', '#' + k); mostrar(); }
const abrir = id => irA(id), volver = () => { if (history.state?.app) history.back(); else { history.replaceState(null, '', '/'); mostrar(true); } };
// El logo y el título dejan todo como al entrar: mapa completo, sin búsqueda ni playa abierta
function inicio(e) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault();
  if (location.hash) history.pushState(null, '', '/'); donde = null; sel = null; info = false; texto = ''; capa = 'v'; document.querySelectorAll('#capas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === 'v'));
  map.stop(); map.invalidateSize(); ir(PL); render(); scrollTo(0, 0);
}
document.querySelectorAll('header a[href="/"], .bar a[href="/"]').forEach(a => a.addEventListener('click', inicio));
history.scrollRestoration = 'manual'; addEventListener('popstate', () => mostrar(true));

// ---- app ----
let instalar = null;
const ofrecer = () => { const w = $('#app'); if (!w) return; w.innerHTML = instalar ? '<button class="bt">Instalar como app</button>' : ''; if (instalar) w.firstChild.onclick = async () => { instalar.prompt(); await instalar.userChoice; instalar = null; ofrecer(); }; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; ofrecer(); }); addEventListener('appinstalled', () => { instalar = null; ofrecer(); });
// Una app queda abierta días: al volver, si el robot publicó datos nuevos o cambió el día, se actualiza sola
let visto = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || Date.now() - visto < 6e5) return; visto = Date.now();
  if (hoyBrasil() !== hoy) return location.reload();
  try { if ((await (await fetch('/datos/mapa.json', {cache: 'no-cache'})).json()).corrida !== corrida) location.reload(); } catch {}
});

// ---- controles ----
const boton = (id, op, act, fn) => { const w = $(id); w.innerHTML = Object.entries(op).map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === String(act)}">${n}</button>`).join(''); w.querySelectorAll('button').forEach(b => b.onclick = () => { w.querySelectorAll('button').forEach(y => y.setAttribute('aria-pressed', y === b)); fn(b.dataset.k); }); };
boton('#capas', Object.fromEntries(Object.entries(CAPAS).map(([k, c]) => [k, c.n])), capa, k => { capa = k; pins(); });
ir(PL); mostrar();
