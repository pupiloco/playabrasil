(async () => {
const $ = s => document.querySelector(s), DN = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n1 = x => x == null ? 's/d' : x.toFixed(1).replace('.', ','), pd = s => new Date(s + 'T12:00'), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const dm = s => `${pd(s).getDate()}/${pd(s).getMonth() + 1}`, card = g => ['N','NE','E','SE','S','SO','O','NO'][Math.round(g / 45) % 8];
let PL, BO, CL, VA, ES;
try { [PL, BO, CL, VA, ES] = await Promise.all(['playas','boletines','clima','valores','estado'].map(async f => { const r = await fetch(`datos/${f}.json`, {cache: 'no-cache'}); if (!r.ok) throw Error(f); return r.json(); })); }
catch (e) { $('#panel').innerHTML = '<div class="aviso mal">No se pudieron cargar los datos. Recargá la página en un rato.</div>'; return; }

// La fecha de hoy es la de Brasil, no la del dispositivo
const hoy = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Sao_Paulo'}).format(new Date());
const edad = s => Math.round((pd(hoy) - pd(s)) / 864e5);
const FAC = {abierta: 1, semi: .7, reparada: .4, bahia: 1}, EXP = {abierta: 'mar abierto', semi: 'semiabierta', reparada: 'reparada', bahia: 'dentro de la bahía'};
const ZN = {sul: 'Zona Sul', barra: 'Barra y Grumari', buzios: 'Búzios'}, V = {si: ['✓','Andá'], ojo: ['!','Con cuidado'], no: ['✕','No te metas'], nd: ['?','Sin dato']}, OR = {si: 0, ojo: 1, nd: 2, no: 3};
const hist = b => BO[b.zona === 'buzios' ? 'buzios' : 'rio'], ult = b => hist(b).at(-1), est = b => ult(b).puntos[b.id];
let d = Math.max(0, CL.dias.indexOf(hoy)), capa = 'v', sel = null, apta = false, calma = false, info = false, zona = 'todo';

function ev(b) {
  const c = CL.zonas[b.clima], ok = est(b), n = ok.length, si = ok.filter(x => x === 1).length, sin = ok.every(x => x == null), u = si / n, f = dm(ult(b).fecha);
  const h = hist(b).slice(-6).map(e => e.playas[b.id]).filter(x => typeof x === 'number'), r = h.length ? h.reduce((a, x) => a + x, 0) / h.length : 0, s = b.verano_25_26 / 100;
  const ola = CL.mar[b.mar].olas[d] * FAC[b.exposicion], lluvia = Math.max(c.lluvia_mm[d], d ? c.lluvia_mm[d - 1] : c.lluvia_ayer) >= 5;
  const vn = b.nordeste && c.rafagas[d] >= 45 && c.viento_dir[d] <= 100;
  const mar = cl(1 - (ola - .6) / 1.4, 0, 1), cli = cl(1 - c.lluvia_prob[d] / 250 - Math.max(0, c.sensacion[d] - 36) * .04 - (vn ? .35 : c.rafagas[d] > 50 ? .1 : 0), 0, 1);
  const m = []; let v = 'si';
  if (sin) { v = 'nd'; m.push(`no se tomó muestra el ${f}`); }
  else if (!si) { v = 'no'; m.push(`demasiada bacteria fecal en ${n > 1 ? `sus ${n} puntos` : 'su único punto'}, según el boletín del ${f}`); }
  else {
    if (u < 1) m.push(`agua apta en ${si} de sus ${n} puntos`);
    if (r < .7) m.push('en los últimos boletines cambió seguido');
    if (s < .6) m.push('el verano pasado dio casi siempre impropia');
    if (lluvia) m.push('lluvia: esperá 24 horas');
    if (ola > 1.5) m.push('mar fuerte para nadar');
    if (edad(ult(b).fecha) > 21) m.push('la medición tiene más de 3 semanas');
    if (m.length) v = 'ojo';
  }
  if (v === 'si') m.push(vn ? 'agua apta, pero con mucho viento' : 'agua apta y con buen historial');
  return {v, m, ola, vn, c, agua: CL.mar[b.mar].agua[d], p: Math.round(u * 35 + r * 15 + s * 10 + mar * 20 + cli * 20)};
}
const nivel = (x, a, b) => x == null ? 'nd' : x >= b ? 'no' : x >= a ? 'ojo' : 'si';
const CAPAS = {
  v: {n: 'Decisión'},
  olas: {n: 'Olas', f: e => e.ola, t: x => n1(x) + ' m', c: x => nivel(x, 1, 1.5)},
  viento: {n: 'Viento', f: e => e.c.rafagas[d], t: x => Math.round(x) + ' km/h', c: x => nivel(x, 40, 50)},
  calor: {n: 'Sensación', f: e => e.c.sensacion[d], t: x => Math.round(x) + '°', c: x => nivel(x, 36, 40)},
  lluvia: {n: 'Lluvia', f: e => e.c.lluvia_prob[d], t: x => x + '%', c: x => nivel(x, 30, 60)},
  agua: {n: 'Agua °C', f: e => e.agua, t: x => x == null ? 's/d' : Math.round(x) + '°', c: x => x == null ? 'nd' : x < 20 ? 'no' : x < 23 ? 'ojo' : 'si'}
};

// ---- mapa ----
const cen = b => { const p = b.puntos, n = p.length; return n % 2 ? p[(n - 1) / 2].ll : [0, 1].map(k => (p[n / 2 - 1].ll[k] + p[n / 2].ll[k]) / 2); };
const caja = bs => L.latLngBounds(bs.flatMap(b => b.puntos.map(p => p.ll))), movil = () => innerWidth <= 860;
const map = L.map('map', {zoomControl: false, minZoom: 7, maxZoom: 18, zoomSnap: .5, attributionControl: false});
L.control.zoom({position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar'}).addTo(map);
L.control.attribution({prefix: false, position: 'bottomleft'}).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>').addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin'}).addTo(map);
const lm = L.layerGroup().addTo(map), lp = L.layerGroup().addTo(map);
const ir = bs => map.fitBounds(caja(bs), {paddingTopLeft: [50, movil() ? 110 : 80], paddingBottomRight: [50, 80], maxZoom: 15});

function pins() {
  lm.clearLayers(); lp.clearLayers();
  const z = map.getZoom(), K = CAPAS[capa], gs = [], lim = z >= 15 ? 0 : z >= 13 ? 30 : 46;
  const xs = PL.map(b => ({b, e: ev(b), p: map.project(cen(b), z)})).sort((a, b) => OR[a.e.v] - OR[b.e.v] || b.e.p - a.e.p);
  // De lejos junta por zona; de cerca, solo lo que se pisa
  for (const x of xs) { const g = z < 11 ? gs.find(g => (g.zona === 'buzios') === (x.b.zona === 'buzios')) : gs.find(g => x.b.id !== sel && g.xs[0].b.id !== sel && g.p.distanceTo(x.p) < lim); g ? g.xs.push(x) : gs.push({xs: [x], p: x.p, zona: x.b.zona}); }
  // Rótulos: abajo, a la derecha, a la izquierda o arriba, lo primero que no se pise
  const ocup = gs.map(g => { const n = g.xs.length > 1 ? 24 * new Set(g.xs.map(x => x.e.v)).size : 17; return [g.p.x - n, g.p.y - 17, g.p.x + n, g.p.y + 17]; });
  const rotulo = (b, p, w) => { const a = b.nombre.length * 7.4; for (const [k, x, y] of [['ab', -a / 2, 18], ['de', w / 2 + 3, -8], ['iz', -w / 2 - a - 3, -8], ['ar', -a / 2, -34]]) { const q = [p.x + x, p.y + y, p.x + x + a, p.y + y + 16]; if (!ocup.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) { ocup.push(q); return `<em class="${k}">${esc(b.nombre)}</em>`; } } return ''; };
  for (const g of gs) {
    if (g.xs.length === 1) {
      const {b, e} = g.xs[0], val = K.f && K.f(e), c = K.f ? K.c(val) : e.v, t = K.f ? K.t(val) : V[e.v][0], w = K.f ? 14 + t.length * 8.5 : 32;
      L.marker(cen(b), {title: `${b.nombre}: ${K.f ? t : V[e.v][1]}`, zIndexOffset: sel === b.id ? 900 : 0, icon: L.divIcon({className: '', iconSize: [Math.max(32, w), 32], html: `<div class="mk ${c} ${sel === b.id ? 'sel' : ''}"><span class="ic">${t}</span>${z >= 12 ? rotulo(b, g.p, Math.max(32, w)) : ''}</div>`})}).on('click', () => abrir(b.id)).addTo(lm);
    } else {
      const bs = g.xs.map(x => x.b), tit = z < 11 ? (g.zona === 'buzios' ? 'Búzios' : 'Río de Janeiro') : '';
      let h;
      if (K.f) { const vs = g.xs.map(x => K.f(x.e)).filter(x => x != null), a = Math.min(...vs), b = Math.max(...vs), peor = capa === 'agua' ? a : b; h = vs.length ? `<span class="${K.c(peor)}">${K.t(a) === K.t(b) ? K.t(a) : `${K.t(a)} a ${K.t(b)}`}</span>` : '<span class="nd">s/d</span>'; }
      else h = ['si','ojo','nd','no'].map(v => { const n = g.xs.filter(x => x.e.v === v).length; return n ? `<span class="${v}">${V[v][0]} ${n}</span>` : ''; }).join('');
      const ll = z < 11 ? caja(bs).getCenter() : cen(bs[0]);
      L.marker(ll, {title: bs.map(b => b.nombre).join(', '), icon: L.divIcon({className: '', iconSize: [0, 0], html: `<div class="gr">${h}</div>${tit ? `<div class="gt">${tit}</div>` : ''}`})}).on('click', () => z < 11 ? ir(bs) : map.setView(ll, Math.min(z + 1.5, 16))).addTo(lm);
    }
  }
  if (z >= 13.5) for (const b of PL) b.puntos.forEach((p, i) => { const o = est(b)[i]; L.circleMarker(p.ll, {radius: 6, weight: 2, color: '#fff', fillOpacity: 1, fillColor: o === 1 ? '#0b7a4b' : o === 0 ? '#c92a2a' : '#65777e'}).bindTooltip(`${esc(b.nombre)}, ${esc(p.nombre)}: ${txt(o)}`).addTo(lp); });
}
map.on('zoomend', pins);
const txt = o => o === 1 ? 'apto' : o === 0 ? 'impropio' : 'sin muestra', kl = o => o === 1 ? 'si' : o === 0 ? 'no' : 'nd';

// ---- panel ----
const IMPROPIA = '<p>“Impropia” quiere decir que el agua tiene demasiados <b>enterococos</b>, bacterias del intestino que delatan cloaca. El INEA la declara así si pasa cualquiera de estas dos cosas:</p><ul><li>la última muestra dio más de <b>400</b> cada 100 ml;</li><li>al menos <b>2 de las últimas 5</b> dieron más de <b>100</b>.</li></ul><p>Por eso puede figurar impropia aunque la última muestra haya dado bien.</p>';
function avisos() {
  const a = [], F = ES.fuentes;
  if (edad(CL.dias[0]) > 1) a.push(`El pronóstico es del ${dm(CL.dias[0])}: hace ${edad(CL.dias[0])} días que no se actualiza.`);
  if (!F.boletines.ok) a.push(`Falló la lectura de boletines. Muestro el último bueno (${dm(BO.rio.at(-1).fecha)} en Río, ${dm(BO.buzios.at(-1).fecha)} en Búzios).`);
  return a.map(x => `<div class="aviso mal">${x}</div>`).join('');
}
function lista() {
  const q = PL.filter(b => zona === 'todo' || b.zona === zona).map(b => ({b, e: ev(b)})).filter(x => (!apta || ['si','ojo'].includes(x.e.v)) && (!calma || x.e.ola <= .8)).sort((x, y) => OR[x.e.v] - OR[y.e.v] || y.e.p - x.e.p), f = pd(CL.dias[d]);
  const e = z => { const x = BO[z].at(-1).fecha, n = edad(x); return `${dm(x)}${n > 0 ? ` (hace ${n} ${n === 1 ? 'día' : 'días'})` : ''}`; };
  $('#panel').innerHTML = `${avisos()}<h2 style="font-size:28px">${zona === 'todo' ? 'Mejores' : ZN[zona]}, ${DN[f.getDay()].toLowerCase()} ${f.getDate()}</h2>
  <div class="aviso">Agua medida: ${[zona !== 'buzios' && `Río ${e('rio')}`, ['todo', 'buzios'].includes(zona) && `Búzios ${e('buzios')}`].filter(Boolean).join(', ')}.</div>
  <div class="fil"><label><input type="checkbox" id="fa" ${apta ? 'checked' : ''}>Solo para meterse</label><label><input type="checkbox" id="fc" ${calma ? 'checked' : ''}>Mar calmo</label></div>
  ${q.map(({b, e}) => `<button class="it ${e.v}" data-id="${b.id}"><span class="ic">${V[e.v][0]}</span><span><b>${esc(b.nombre)}</b><small>${ZN[b.zona]}: ${e.m[0]}</small></span><span class="big">${['si','ojo'].includes(e.v) ? e.p : '–'}</span></button>`).join('') || '<p>Ninguna playa cumple los filtros ese día.</p>'}
  <button class="lk" id="in">Qué significa, comida, agua y fuentes</button>`;
  $('#fa').onchange = e => { apta = e.target.checked; lista(); }; $('#fc').onchange = e => { calma = e.target.checked; lista(); };
  $('#in').onclick = () => { info = true; render(); };
  document.querySelectorAll('.it').forEach(x => x.onclick = () => abrir(x.dataset.id));
}
function ficha(b) {
  const e = ev(b), c = e.c, ok = est(b), H = hist(b).slice(-8);
  const vals = i => { const v = VA.puntos[`${b.id}/${i}`]; return v ? `<div class="vals">${v.slice(-5).map(x => `<span class="${x.valor > 400 ? 'no' : x.valor > 100 ? 'ojo' : 'si'}"><b>${x.menor ? '&lt;' : x.mayor ? '&gt;' : ''}${x.valor}</b>${dm(x.fecha)}</span>`).join('')}</div>` : ''; };
  const hay = b.puntos.some((_, i) => VA.puntos[`${b.id}/${i}`]);
  $('#panel').innerHTML = `<button class="lk" id="vo">Ver todas</button><h2 style="font-size:36px">${esc(b.nombre)}</h2><p style="color:var(--mut)">${ZN[b.zona]}. ${esc(b.texto)}</p>
  <div class="ver ${e.v}"><span class="big">${V[e.v][1]}</span><span>${e.m.join('; ')}.</span></div>${b.nota ? `<p>${esc(b.nota)}</p>` : ''}
  <div class="dat"><div><span class="big">${n1(e.ola)} m</span>olas, ${EXP[b.exposicion]}</div><div><span class="big">${e.agua == null ? 's/d' : n1(e.agua) + ' °C'}</span>agua</div><div><span class="big">${Math.round(c.rafagas[d])} ${card(c.viento_dir[d])}</span>ráfagas, km/h${e.vn ? ', de frente' : ''}</div><div><span class="big">${Math.round(c.sensacion[d])} °C</span>sensación</div><div><span class="big">${c.lluvia_prob[d]}%</span>lluvia</div><div><span class="big">${Math.round(c.uv[d])}</span>índice UV</div></div>
  <h3>Puntos medidos el ${dm(ult(b).fecha)}</h3><ul class="pts">${b.puntos.map((p, i) => `<li class="${kl(ok[i])}"><div class="f"><i></i><span>${esc(p.nombre)}</span><b>${txt(ok[i])}</b></div>${vals(i)}</li>`).join('')}</ul>
  <p style="color:var(--mut)">${hay ? 'Enterococos por 100 ml en las últimas muestras. Verde hasta 100, amarillo hasta 400, rojo más de 400. El archivo de valores puede ir atrasado respecto del boletín.' : 'El boletín solo dice apto o impropio. Los valores salen de otro archivo del INEA, que todavía no se pudo leer.'}</p>
  <details ${e.v === 'no' ? 'open' : ''}><summary>Qué significa impropia</summary>${IMPROPIA}</details>
  <h3>Boletines anteriores</h3><div class="his">${H.map(x => { const v = x.playas[b.id], n = typeof v === 'number'; return `<span class="${!n ? 'nd' : v >= .999 ? 'si' : v > 0 ? 'ojo' : 'no'}"><b>${n ? Math.round(v * 100) + '%' : v === '?' ? '≠' : 's/d'}</b>${dm(x.fecha)}</span>`; }).join('')}</div>
  <p style="margin-top:8px;color:var(--mut)">Porcentaje de puntos aptos. “≠”: dos medios publicaron resultados distintos. En el verano 2025/26, el ${String(b.verano_25_26).replace('.', ',')}% de las muestras dio apta. Puntaje del día: ${['si','ojo'].includes(e.v) ? e.p + ' de 100' : 'no aplica'}.</p>`;
  $('#vo').onclick = () => { sel = null; render(); };
}
function ayuda() {
  const F = ES.fuentes, fila = (n, k, u) => `<li><a href="${u}">${n}</a>: ${F[k].ok ? `al día (${dm(F[k].ultimo_ok)})` : `sin lectura nueva${F[k].ultimo_ok ? ` desde el ${dm(F[k].ultimo_ok)}` : ''}`}</li>`;
  $('#panel').innerHTML = `<button class="lk" id="vo">Volver a la lista</button><h2 style="font-size:32px">Cómo leer el mapa</h2>
  <h3>Impropia</h3>${IMPROPIA}
  <h3>Comida y agua</h3><ul><li><b>Evitá</b> camarón, queijo coalho, churrasquinho y mariscos de ambulante. En las playas de Río está <a href="https://www.legisweb.com.br/legislacao/?id=404254">prohibido venderlos</a>, igual que cocinar o cortar fruta en la arena.</li><li><b>Mejor</b> bebidas cerradas, biscoito, helado y açaí industrial, y fruta envasada.</li><li><b>Agua:</b> embotellada o filtrada. La de red sale tratada, pero <a href="https://planrio.com/tap-water-rio">cañerías y tanques viejos la afectan</a>.</li><li><b>Hielo:</b> bien en bares y restaurantes; evitá el suelto de conservadora.</li></ul>
  <h3>Reglas para meterse</h3><ul><li>Si llovió fuerte, esperá 24 horas aunque figure apta.</li><li>Nunca cerca de canales, ríos o desagües.</li><li>Emergencias: SAMU 192, bomberos y guardavidas 193.</li></ul>
  <h3>Puntaje</h3><p><b>Puntaje = Último boletín × 35 + Historial de boletines × 15 + Verano pasado × 10 + Mar × 20 + Clima × 20</b></p><ul><li><b>Último boletín:</b> parte de los puntos aptos, de 0 a 1.</li><li><b>Historial de boletines:</b> promedio de los últimos 6, de 0 a 1.</li><li><b>Verano pasado:</b> parte de las muestras aptas en 2025/26, de 0 a 1.</li><li><b>Mar:</b> 1 con olas de hasta 0,6 m y 0 desde 2 m. En playas semiabiertas cuenta el 70% de la ola del modelo; en reparadas, el 40%.</li><li><b>Clima:</b> 1 menos descuentos por lluvia, sensación de más de 36 °C y ráfagas.</li></ul><p>En palabras: 60 de los 100 puntos dependen del agua y 40 del día. Es un criterio propio, no un índice oficial.</p>
  <h3>Fuentes</h3><ul>${fila('Boletines del INEA, vía PraiaLimpa', 'boletines', 'https://praialimpa.net/rio-de-janeiro/')}${fila('Clima y mar, Open-Meteo', 'clima', 'https://open-meteo.com/')}${fila('Valores de enterococos, INEA', 'valores', 'https://www.inea.rj.gov.br/ar-agua-e-solo/como-e-feito-o-monitoramento-das-praias/')}<li><a href="https://praiashoje.com.br/relatorios">Verano pasado, PraiasHoje</a></li><li>Coordenadas de Río: <a href="https://github.com/pavalucas/banho-livre">Banho Livre</a> (MIT). Son aproximadas.</li></ul><p style="color:var(--mut)">Última corrida: ${new Date(ES.corrida).toLocaleString('es-AR', {timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short'})}, hora de Brasil. Los boletines anteriores al 21/12/2026 salen de la prensa.</p>`;
  $('#vo').onclick = () => { info = false; render(); };
}
function render(arriba = true) { pins(); sel ? ficha(PL.find(b => b.id === sel)) : info ? ayuda() : lista(); if (arriba) $('#panel').scrollTop = 0; }
function abrir(id) { sel = id; info = false; const b = PL.find(x => x.id === id); map.setView(cen(b), Math.max(map.getZoom(), 14)); render(); if (movil()) $('#panel').scrollIntoView({block: 'start'}); }

// ---- controles ----
const boton = (id, op, act, fn) => { const w = $(id); w.innerHTML = Object.entries(op).map(([k, n]) => `<button data-k="${k}" ${act != null ? `aria-pressed="${k === String(act)}"` : ''}>${n}</button>`).join(''); w.querySelectorAll('button').forEach(b => b.onclick = () => { if (act != null) w.querySelectorAll('button').forEach(y => y.setAttribute('aria-pressed', y === b)); fn(b.dataset.k); }); };
boton('#dias', Object.fromEntries(CL.dias.map((s, i) => [i, `${s === hoy ? 'Hoy' : DN[pd(s).getDay()]} ${pd(s).getDate()}`])), d, k => { d = +k; render(false); });
boton('#capas', Object.fromEntries(Object.entries(CAPAS).map(([k, c]) => [k, c.n])), capa, k => { capa = k; pins(); });
boton('#ir', {todo: 'Todo', sul: 'Zona Sul', barra: 'Barra', buzios: 'Búzios'}, zona, k => { zona = k; sel = null; info = false; ir(k === 'todo' ? PL : PL.filter(b => b.zona === k)); render(); });
ir(PL); render();
})();
