// Preguntas frecuentes (/preguntas/): lo que la gente le pregunta a Google y a los asistentes de IA.
//
// Cada artículo abre con una respuesta corta que se entiende sola (es lo que se cita), sigue con el detalle y cierra con
// fuentes. Los números salen de los datos del día. Lo normativo y sanitario está escrito a mano: REVISADO dice cuándo se
// verificó por última vez contra las fuentes. Para sumar una pregunta, agregá un objeto a la lista de `preguntas`.
export const PUBLICADO = '2026-12-28', REVISADO = '2026-12-28';

const F = {
  cetesb: ['CETESB, conceptos y metodología de balneabilidad (San Pablo)', 'https://cetesb.sp.gov.br/praias/wp-content/uploads/sites/31/2024/06/Apendice-B-Conceitos-e-Metodologias.pdf'],
  inea: ['INEA, cartilla “¿La playa que frecuentás está apta?” (Río de Janeiro)', 'https://www.inea.rj.gov.br/wp-content/uploads/2019/01/Cartilha_A-Praia-que-Voc%C3%AA-Frequenta-Est%C3%A1-Pr%C3%B3pria-para-Banho.pdf'],
  ineaBol: ['INEA, boletín de junio de 2026 con las recomendaciones a bañistas', 'https://www.inea.rj.gov.br/wp-content/uploads/2026/06/campos_boletim.pdf'],
  ima: ['IMA, anuario de balneabilidad (Santa Catarina)', 'https://balneabilidade.ima.sc.gov.br/assets/3910_05_Anuario_de_Balneabilidade.pdf'],
  conama: ['Resolución CONAMA 274/2000, norma nacional de balneabilidad', 'https://cetesb.sp.gov.br/praias/wp-content/uploads/sites/31/2024/06/Anexo-1-Conama-274.pdf'],
  folha: ['Diário do Rio, 21/12/2026, sobre el relevamiento anual de la Folha de S.Paulo', 'https://diariodorio.com/meio-ambiente/2026/12/21/qualidade-da-agua-piora-em-todos-os-pontos-de-ipanema-leblon-e-flamengo-na-chegada-do-verao.html'],
  nacion: ['La Nación, 23/12/2026, riesgos sanitarios en las playas de Brasil', 'https://www.lanacion.com.ar/sociedad/verano-en-brasil-los-riesgos-sanitarios-ante-el-aumento-de-puntos-no-aptos-para-banarse-en-el-mar-nid23122026/'],
  cdc: ['CDC, cómo visitar mares, lagos y ríos sin enfermarse', 'https://www.cdc.gov/healthy-swimming/safety/how-to-safely-visit-oceans-lakes-and-rivers.html'],
  cdcAgua: ['CDC Yellow Book 2026, precauciones con comida y agua para viajeros', 'https://www.cdc.gov/yellow-book/hcp/preparing-international-travelers/food-and-water-precautions-for-travelers.html'],
  prolagos: ['Prolagos, informe anual de calidad del agua de Búzios', 'https://prolagos.com.br/wp-content/uploads/2025/03/Relatorio-Anual-de-Qualidade-da-Agua-2024.pdf'],
  publica: ['Agência Pública y ((o))eco, “¿Se puede tomar esa agua?”', 'https://www.oeco.org.br/wp-content/uploads/wp-post-to-pdf-enhanced-cache/1/28113-da-para-beber-essa-agua.pdf'],
  decreto: ['Prefeitura de Río, Decreto Rio 56.160 de 2025 sobre el uso de la orla', 'https://ordempublica.prefeitura.rio/wp-content/uploads/sites/30/2025/09/decreto-rio-56160.pdf'],
  nsc: ['NSC Total, diciembre de 2026, Praia Central de Balneário Camboriú', 'https://www.nsctotal.com.br/meio-ambiente/a-uma-semana-do-reveillon-praia-central-de-balneario-camboriu-tem-8-pontos-improprios-para-banho-dos-10-monitorados'],
  guia: ['Viaje na Viagem, guía de las playas de Búzios', 'https://www.viajenaviagem.com/destino/buzios/praias'],
  nscViejo: ['NSC Total, tercera semana seguida de la Praia Central impropia', 'https://www.nsctotal.com.br/?p=7038695'],
  datos: ['Playa Brasil, datos del día (INEA vía PraiaLimpa, CETESB, IMA y Open-Meteo)', '/api/v1/estado.json'],
};

/** c: {L, LG, de, fecha, larga, num, esc, ruta, VEREDICTO, ordenar}. Devuelve los artículos ya escritos. */
export function preguntas(c) {
  const {L, LG, de, fecha, larga, num, esc, ruta, VEREDICTO, ordenar} = c;
  const p = (...x) => x.map(t => `<p>${t}</p>`).join(''), ul = x => `<ul>${x.map(t => `<li>${t}</li>`).join('')}</ul>`, h = t => `<h2>${t}</h2>`;
  const y = v => v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} y ${v.at(-1)}`, a = b => `<a href="${ruta(b)}">${esc(b.nombre)}</a>`, al = l => `<a href="/lugares/${l.id}/">${esc(l.nombre)}</a>`;
  const tabla = (cab, filas) => `<div class="scroll"><table><thead><tr>${cab.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr><th>${f[0]}</th>${f.slice(1).map(t => String(t).startsWith('<td') ? t : `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ver = b => { const v = de(b).v; return `<td class="${v}"><b>${VEREDICTO[v]}</b></td>`; }, hoy = larga(fecha), nn = (n, s, q) => `${n} ${n === 1 ? s : q}`;
  const id = k => L.find(b => b.id === k), lug = k => LG.find(l => l.id === k), RIO = lug('rio-de-janeiro'), BUZ = lug('buzios'), BC = lug('balneario-camboriu');
  const muestra = l => larga(l.playas.reduce((m, b) => b.fecha > m ? b.fecha : m, '')), estan = v => l => l.playas.filter(b => de(b).v === v);
  const pts = l => { const o = l.playas.flatMap(b => b.puntos.map(q => q.ok)).filter(x => x != null); return {n: o.length, si: o.filter(x => x === 1).length, pc: o.length ? o.filter(x => x === 1).length / o.length * 100 : 0}; };
  const no = L.filter(b => de(b).v === 'no'), noRio = estan('no')(RIO), peor = LG.map(l => ({l, n: estan('no')(l).length})).filter(x => x.n).sort((x, z) => z.n - x.n);
  const rk = LG.map(l => ({l, ...pts(l)})).filter(x => x.n >= 4).sort((x, z) => z.pc - x.pc || z.n - x.n), cien = rk.filter(x => x.pc === 100), pR = pts(RIO), pB = pts(BUZ), pc = x => `${num(x, 0)}%`;
  const tres = ['copacabana', 'ipanema', 'leblon'].map(id);
  const calmas = L.filter(b => b.uf === 'RJ' && b.exposicion === 'reparada').map(b => ({b, e: de(b)})).sort(ordenar), calmasSi = calmas.filter(x => x.e.v === 'si').map(x => x.b);
  const central = BC?.playas.find(b => /central/i.test(b.nombre)), eC = central && de(central), otrasBC = BC?.playas.filter(b => b !== central) ?? [];

  return [
    {id: 'que-playas-de-brasil-estan-contaminadas', datos: true, q: '¿Qué playas de Brasil están contaminadas hoy?', titulo: 'Playas contaminadas en Brasil hoy: lista por ciudad',
      desc: `${no.length} de ${L.length} playas de Río, Búzios, San Pablo y Santa Catarina tienen agua impropia al ${hoy}. Lista por ciudad.`,
      corta: `Al ${hoy}, ${no.length} de las ${L.length} playas que sigue Playa Brasil en Río, Búzios, San Pablo y Santa Catarina tienen agua impropia en todos sus puntos de control. En la ciudad de Río son ${noRio.length}: ${y(noRio.map(b => b.nombre)) || 'ninguna'}. En Búzios, ${estan('no')(BUZ).length || 'ninguna'}. Cambia con cada boletín, en general una vez por semana.`,
      cuerpo: h('Ciudades con más playas impropias') + tabla(['Ciudad', 'Estado', 'Playas impropias', 'Puntos aptos'], peor.slice(0, 15).map(x => { const q = pts(x.l); return [al(x.l), x.l.uf, `${x.n} de ${x.l.playas.length}`, `${q.si} de ${q.n}`]; }))
        + p('Entrá a cada ciudad para ver el detalle por playa y qué alternativa tenés cerca. <a href="/playas/">Todas las ciudades</a>.')
        + h('¿Está peor que otros años?') + p('Sí, en Río. Según el relevamiento anual de la Folha de S.Paulo con datos del INEA, el estado pasó de 63 puntos “pésimos” a 96: son los que dieron impropio en más de la mitad de las mediciones entre noviembre de 2025 y octubre de 2026. En Ipanema, Leblon y Flamengo empeoraron todos los puntos.')
        + h('Qué no cubre esta lista') + p('Bahía, el nordeste, Paraná y el resto del estado de Río (Cabo Frio, Arraial, Angra, Paraty, Niterói) tienen controles propios que todavía no seguimos. Que una playa no figure acá no significa que esté limpia.'),
      fuentes: ['datos', 'folha', 'nacion'], rel: ['que-significa-praia-impropria', 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'como-saber-si-una-playa-de-brasil-esta-apta']},

    {id: 'se-puede-nadar-en-copacabana-ipanema-y-leblon', datos: true, q: '¿Se puede nadar en Copacabana, Ipanema y Leblon?', titulo: '¿Se puede nadar en Copacabana, Ipanema y Leblon hoy?',
      desc: `Control del ${larga(tres[0].fecha)}: ${tres.map(b => `${b.nombre}, ${de(b).aptos} de ${de(b).medidos} puntos aptos`).join('; ')}.`,
      corta: `Depende de la semana y del tramo. En el último control del INEA, del ${larga(tres[0].fecha)}, ${y(tres.map(b => `${b.nombre} dio ${de(b).aptos ? `aptos ${de(b).aptos} de sus ${de(b).medidos} puntos` : `impropia en ${de(b).medidos === 1 ? 'su único punto' : `sus ${de(b).medidos} puntos`}`}`))}. ${tres.some(b => de(b).v === 'no') ? `Hoy conviene no meterse al agua en ${y(tres.filter(b => de(b).v === 'no').map(b => b.nombre))}.` : 'Hoy ninguna de las tres está impropia en todos sus puntos.'} Cerca, ${y(['leme', 'vermelha', 'arpoador'].map(id).filter(b => de(b).v === 'si').map(b => b.nombre)) || 'ninguna de las alternativas habituales'} ${['leme', 'vermelha', 'arpoador'].map(id).filter(b => de(b).v === 'si').length === 1 ? 'figura apta' : 'figuran aptas'}.`,
      cuerpo: h('Punto por punto') + tabla(['Punto de control', 'Playa', 'Último control'], tres.flatMap(b => b.puntos.map(q => [esc(q.nombre), a(b), `<td class="${q.ok === 1 ? 'si' : q.ok === 0 ? 'no' : 'nd'}"><b>${q.ok === 1 ? 'apto' : q.ok === 0 ? 'impropio' : 'sin muestra'}</b></td>`])))
        + h('Dónde ir en la Zona Sul') + tabla(['Playa', 'Hoy', 'Por qué'], L.filter(b => b.zona === 'sul').map(b => ({b, e: de(b)})).sort(ordenar).slice(0, 7).map(({b, e}) => [a(b), ver(b), `<td class="tx">${esc(e.motivos[0])}</td>`]))
        + h('Por qué cambia tanto') + p('El agua de mar abierto se renueva rápido. Lo que la ensucia es lo que baja de la ciudad: canales, desagües pluviales y conexiones de cloaca irregulares, sobre todo cuando llueve. Por eso el resultado es distinto entre un punto y otro de la misma playa.')
        + p('En el balance anual de la Folha (noviembre de 2025 a octubre de 2026), Ipanema tuvo un punto “ruim” y dos “péssimos”, y Leblon dos “ruins” y uno “péssimo”. Un año antes los seis eran “regulares”.'),
      fuentes: ['datos', 'folha', 'cetesb'], rel: ['playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia', 'rio-o-buzios-donde-esta-mas-limpia-el-agua']},

    {id: 'que-significa-praia-impropria', q: '¿Qué significa que una playa sea “imprópria” en Brasil?', titulo: '¿Qué significa praia imprópria para banho?',
      desc: '“Imprópria para banho” quiere decir que el agua superó el límite de bacterias fecales. Qué se mide y cuál es el límite en Río, San Pablo y Santa Catarina.',
      corta: '“Imprópria para banho” significa que el agua tiene más bacterias de origen fecal que las permitidas para bañarse, según la norma nacional CONAMA 274 de 2000. No es un cierre de la playa: podés estar en la arena, pero el organismo ambiental recomienda no entrar al mar. “Própria” quiere decir apta.',
      cuerpo: h('Cuál es el límite') + tabla(['Estado', 'Qué mide', 'Impropia si…'], [['Río de Janeiro (INEA)', 'Enterococos', '<td class="tx">2 o más de las últimas 5 muestras pasan de 100 cada 100 ml, o la última pasa de 400</td>'], ['San Pablo (CETESB)', 'Enterococos', '<td class="tx">2 o más de las últimas 5 muestras pasan de 100 cada 100 ml, o la última pasa de 400</td>'], ['Santa Catarina (IMA)', 'Escherichia coli', '<td class="tx">más del 20% de las muestras de las últimas 5 semanas pasa de 800 cada 100 ml, o la última pasa de 2.000</td>']])
        + h('¿Puede estar impropia aunque la última muestra haya dado bien?') + p('Sí. La clasificación mira las últimas cinco semanas. Si dos muestras recientes dieron mal, la playa sigue impropia aunque la de esta semana esté limpia.')
        + h('¿Y si solo un sector está impropio?') + p('En las playas largas hay varios puntos de control y cada uno se clasifica por separado. Impropio en un punto no condena a toda la playa, pero sí al tramo cercano. En Playa Brasil esas figuran “Con cuidado”.')
        + h('¿Qué significan las banderas?') + p('En San Pablo, CETESB marca con bandera verde las playas aptas y con roja las impropias. No la confundas con la bandera roja de los guardavidas, que avisa de mar peligroso.'),
      fuentes: ['inea', 'cetesb', 'ima', 'conama'], rel: ['que-pasa-si-me-meto-en-una-playa-impropia', 'como-saber-si-una-playa-de-brasil-esta-apta', 'que-playas-de-brasil-estan-contaminadas']},

    {id: 'que-pasa-si-me-meto-en-una-playa-impropia', q: '¿Qué pasa si me meto en una playa impropia?', titulo: '¿Qué pasa si me meto al mar en una playa impropia?',
      desc: 'Lo más común es una gastroenteritis. También puede haber infecciones de oídos, ojos, garganta y piel. Quiénes corren más riesgo y cuándo ir al médico.',
      corta: 'Aumenta el riesgo de enfermarte, pero no es seguro que pase. Según CETESB, lo más común es la gastroenteritis, con diarrea. También puede haber infecciones de ojos, oídos, nariz, garganta y piel. La mayoría de los casos son leves. Chicos, adultos mayores y personas con defensas bajas corren más riesgo, sobre todo si tragan agua.',
      cuerpo: h('Ya me metí, ¿qué hago?') + ul(['Duchate y sacate la malla mojada.', 'Lavate las manos antes de comer.', 'Prestá atención a los síntomas los días siguientes: pueden aparecer a las pocas horas o varios días después, incluso ya de vuelta en casa.'])
        + h('Cuándo ir al médico') + p('Los especialistas que consultó La Nación recomiendan consultar si hay:') + ul(['vómitos que no dejan tomar líquido;', 'fiebre alta que no baja;', 'dolor abdominal fuerte;', 'mareos o poca orina;', 'sangre en el vómito o en la materia fecal.'])
        + p('En un chico, el decaimiento marcado, la confusión, la boca seca o llorar sin lágrimas necesitan atención inmediata.')
        + h('Qué no hacer') + p('No tomes antibióticos ni antidiarreicos por tu cuenta: en algunas infecciones pueden empeorar el cuadro. Contale al médico que estuviste en el mar y en qué playa.')
        + h('Teléfonos en Brasil') + p('SAMU (ambulancias) 192. Bomberos y guardavidas 193.')
        + p('<small>Esto es información general y no reemplaza una consulta médica.</small>'),
      fuentes: ['cetesb', 'nacion', 'cdc'], rel: ['que-significa-praia-impropria', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia', 'se-puede-tomar-agua-de-la-canilla-en-rio-y-buzios']},

    {id: 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia', q: '¿Cuánto hay que esperar para meterse al mar después de la lluvia?', titulo: '¿Cuánto esperar para nadar en el mar después de llover?',
      desc: 'Al menos 24 horas después de una lluvia fuerte, según CETESB, aunque la playa figure apta. Por qué la lluvia ensucia el mar y qué zonas evitar siempre.',
      corta: 'Al menos 24 horas después de una lluvia intensa, aunque la playa figure apta. Es la recomendación de CETESB, el organismo ambiental de San Pablo. En Santa Catarina, el IMA habla de 24 a 48 horas. La lluvia arrastra cloaca y basura de la calle al mar, y el boletín semanal puede no reflejarlo todavía.',
      cuerpo: h('Por qué la lluvia ensucia el mar') + p('El agua de lluvia baja por desagües, arroyos y canales con todo lo que encuentra: residuos, materia fecal de animales y cloaca de conexiones irregulares. Las bacterias en el mar suben de golpe cerca de esas salidas.')
        + h('¿Y si llovió poco?') + p('Las recomendaciones hablan de lluvias intensas. Playa Brasil es más prudente: desde 5 mm en el día o el anterior, la playa pasa a “Con cuidado”.')
        + h('Zonas que conviene evitar siempre') + ul(['La salida de canales, arroyos y ríos, y los tramos pegados.', 'Los caños de desagüe pluvial sobre la arena.', 'El agua turbia o con olor, aunque el boletín diga que está apta.'])
        + p('¿Va a llover? En <a href="/playas/">la página de cada playa y ciudad</a> está el pronóstico, y el <a href="/">mapa</a> muestra los próximos 8 días.'),
      fuentes: ['cetesb', 'ineaBol', 'nacion', 'cdc'], rel: ['que-pasa-si-me-meto-en-una-playa-impropia', 'como-saber-si-una-playa-de-brasil-esta-apta', 'que-playas-de-brasil-estan-contaminadas']},

    {id: 'rio-o-buzios-donde-esta-mas-limpia-el-agua', datos: true, q: '¿Río o Búzios: dónde está más limpia el agua?', titulo: '¿Río o Búzios? Dónde está más limpia el agua del mar',
      desc: `Último control: ${pc(pB.pc)} de los puntos aptos en Búzios y ${pc(pR.pc)} en la ciudad de Río. Comparación playa por playa.`,
      corta: `${pB.pc > pR.pc ? 'En Búzios' : pB.pc < pR.pc ? 'En Río' : 'Están parejas'}${pB.pc === pR.pc ? '' : ', por el último control'}. En Búzios dieron aptos ${pB.si} de ${pB.n} puntos (muestra del ${muestra(BUZ)}) y en la ciudad de Río, ${pR.si} de ${pR.n} (muestra del ${muestra(RIO)}). Los dos datos son del INEA. En Río también hay playas con buen historial, como ${y(['leme', 'vermelha', 'prainha', 'reserva'].map(id).filter(b => de(b).v === 'si').map(b => b.nombre).slice(0, 3)) || 'las de la zona oeste'}.`,
      cuerpo: h('Comparación') + tabla(['', 'Río de Janeiro', 'Búzios'], [['Playas para ir hoy', `${estan('si')(RIO).length} de ${RIO.playas.length}`, `${estan('si')(BUZ).length} de ${BUZ.playas.length}`], ['Playas impropias', estan('no')(RIO).length, estan('no')(BUZ).length], ['Puntos aptos', pc(pR.pc), pc(pB.pc)], ['Frecuencia de control', 'semanal', 'más espaciada'], ['Detalle', al(RIO), al(BUZ)]])
        + h('Lo que hay que saber de Búzios') + p('Sus playas se controlan con menos frecuencia, así que el dato puede tener más días. Mirá siempre la fecha de la muestra. Y no todas son iguales: Armação, en el centro, dio impropia en todos los controles del verano 2025/26.')
        + h('Lo que hay que saber de Río') + p('El problema se concentra en la bahía de Guanabara (Botafogo, Flamengo, Urca, Glória) y en las salidas de canales de Ipanema, Leblon y São Conrado. Hacia el oeste, Reserva, Recreio y Prainha suelen dar mejor.')
        + h('Mar y olas') + p('Búzios es una península: casi siempre hay una playa reparada del viento. En Río, casi todo es mar abierto.'),
      fuentes: ['datos', 'folha'], rel: ['playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', 'se-puede-nadar-en-copacabana-ipanema-y-leblon', 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia']},

    {id: 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', datos: true, q: '¿Qué ciudades de Brasil tienen las playas más limpias?', titulo: 'Playas más limpias de Brasil: ranking por ciudad',
      desc: `Ranking de ${rk.length} ciudades de Río, San Pablo y Santa Catarina por porcentaje de puntos aptos en el último control oficial.`,
      corta: `De las ${rk.length} ciudades de Río, San Pablo y Santa Catarina con al menos 4 puntos de control vigentes, ${cien.length ? `${cien.length === 1 ? 'una tiene' : `${cien.length} tienen`} todos los puntos aptos al ${hoy}: ${y(cien.map(x => x.l.nombre))}` : `la mejor al ${hoy} es ${rk[0].l.nombre}, con ${pc(rk[0].pc)} de puntos aptos`}. Las peores son ${y(rk.slice(-3).reverse().map(x => `${x.l.nombre} (${pc(x.pc)})`))}. Mide bacterias en el agua, no transparencia ni basura.`,
      cuerpo: h('Ranking completo') + tabla(['Ciudad', 'Aptos', 'Puntos', 'Estado'], rk.map(x => [al(x.l), pc(x.pc), `${x.si} de ${x.n}`, x.l.uf]))
        + h('Cómo leerlo') + p('Es una foto del último boletín de cada organismo: INEA en Río, CETESB en San Pablo e IMA en Santa Catarina. Una semana de lluvia puede cambiar mucho el orden. Quedan afuera las ciudades con menos de 4 puntos, porque una sola muestra les mueve todo el porcentaje.')
        + p('Bahía, el nordeste, Paraná y el resto del estado de Río no están en la comparación.'),
      fuentes: ['datos', 'conama'], rel: ['que-playas-de-brasil-estan-contaminadas', 'rio-o-buzios-donde-esta-mas-limpia-el-agua', ...(BC ? ['se-puede-nadar-en-balneario-camboriu'] : [])]},

    ...(central ? [{id: 'se-puede-nadar-en-balneario-camboriu', datos: true, q: '¿Se puede nadar en Balneário Camboriú?', titulo: '¿Se puede nadar en Balneário Camboriú hoy?',
      desc: `Praia Central: ${eC.aptos} de ${eC.medidos} puntos aptos en el control del ${larga(central.fecha)}. Qué otras playas de la ciudad están aptas.`,
      corta: `${eC.v === 'no' ? 'En la Praia Central, hoy no conviene.' : eC.aptos === eC.medidos ? 'Sí, según el último control.' : 'En la Praia Central, solo en algunos tramos.'} El control del IMA del ${larga(central.fecha)} dio aptos ${eC.aptos} de sus ${eC.medidos} puntos. ${otrasBC.filter(b => de(b).v !== 'no' && de(b).aptos === de(b).medidos).length ? `Fuera del centro, dieron aptas ${y(otrasBC.filter(b => de(b).aptos === de(b).medidos).map(b => b.nombre))}.` : 'Las demás playas de la ciudad tampoco dieron todas aptas.'}`,
      cuerpo: h('Praia Central, punto por punto') + `<ul class="pts">${[...central.puntos].sort((q, z) => (z.ok ?? -1) - (q.ok ?? -1)).map(q => `<li class="${q.ok === 1 ? 'si' : q.ok === 0 ? 'no' : 'nd'}"><i></i>${esc(q.nombre)}<b>${q.ok === 1 ? 'apto' : q.ok === 0 ? 'impropio' : 'sin muestra'}</b></li>`).join('')}</ul>`
        + h('Las otras playas') + tabla(['Playa', 'Hoy', 'Puntos aptos'], otrasBC.map(b => [a(b), ver(b), `${de(b).aptos} de ${de(b).medidos}`]))
        + h('¿Es algo de este año?') + p('No es nuevo. En veranos anteriores la prensa local informó semanas con los 10 puntos de la Praia Central impropios. La empresa municipal de agua, Emasa, también hace controles propios.')
        + h('Alternativas cerca') + p(`Mirá ${y(['bombinhas', 'itapema', 'porto-belo', 'itajai'].map(lug).filter(Boolean).map(al))}.`),
      fuentes: ['datos', 'nsc', 'nscViejo', 'ima'], rel: ['que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'que-significa-praia-impropria', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia']}] : []),

    {id: 'playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', datos: true, q: '¿Qué playas de Río y Búzios son tranquilas para ir con chicos?', titulo: 'Playas tranquilas para ir con chicos en Río y Búzios',
      desc: `Playas reparadas y con agua apta hoy: ${y(calmasSi.slice(0, 5).map(b => b.nombre)) || 'ninguna'}. Olas y calidad del agua, actualizado cada día.`,
      corta: `Las más reparadas del oleaje son ${y(calmas.filter(x => x.b.region === 'buzios').map(x => x.b.nombre))} en Búzios${calmas.some(x => x.b.region === 'rio') ? ` y ${y(calmas.filter(x => x.b.region === 'rio').map(x => x.b.nombre))} en Río` : ''}. Al ${hoy}, ${calmasSi.length ? `${calmasSi.length === 1 ? 'tiene' : 'tienen'} agua apta y sin alertas ${y(calmasSi.map(b => b.nombre))}` : 'ninguna está libre de alertas'}. Ferradura es una favorita de las familias, por el agua mansa y baja.`,
      cuerpo: h('Estado de hoy') + tabla(['Playa', 'Ciudad', 'Hoy', 'Olas', 'Agua'], calmas.map(({b, e}) => [a(b), b.region === 'rio' ? 'Río' : 'Búzios', ver(b), `${num(e.ola)} m`, `${num(e.agua, 0)} °C`]))
        + h('Antes de meterlos al agua') + ul(['Revisá que la muestra sea reciente y que no haya llovido fuerte en las últimas 24 horas. Los chicos se enferman más porque tragan agua.', 'No los dejes jugar en los arroyitos y desagües que cruzan la arena: suele ser el agua más sucia de la playa.', 'Quedate cerca de un puesto de guardavidas y al alcance de la mano, aunque el mar esté planchado.'])
        + p('Las olas son una estimación por el tipo de playa y el pronóstico. En el lugar mandan los guardavidas.'),
      fuentes: ['datos', 'guia', 'cetesb', 'cdc'], rel: ['rio-o-buzios-donde-esta-mas-limpia-el-agua', 'se-puede-nadar-en-copacabana-ipanema-y-leblon', 'que-pasa-si-me-meto-en-una-playa-impropia']},

    {id: 'como-saber-si-una-playa-de-brasil-esta-apta', q: '¿Cómo saber si una playa de Brasil está apta para bañarse?', titulo: 'Cómo saber si una playa de Brasil está apta para bañarse',
      desc: 'Dónde mirar el boletín oficial de cada estado (INEA, CETESB, IMA, INEMA), qué fecha revisar y qué señales te avisan en la arena.',
      corta: 'Mirá el boletín de balneabilidad del organismo ambiental del estado: INEA en Río, CETESB en San Pablo, IMA en Santa Catarina e INEMA en Bahía. Buscá el punto más cercano, fijate que diga “própria” y revisá la fecha de la muestra. Si llovió fuerte después, esperá 24 horas igual.',
      cuerpo: h('Dónde está cada boletín') + ul(['<b>Río de Janeiro y Búzios:</b> <a href="https://www.inea.rj.gov.br/ar-agua-e-solo/balneabilidade-das-praias/">INEA</a>. El sitio suele fallar; <a href="https://praialimpa.net/rio-de-janeiro/">PraiaLimpa</a> republica los datos.', '<b>San Pablo:</b> <a href="https://cetesb.sp.gov.br/praias/">CETESB</a>.', '<b>Santa Catarina:</b> <a href="https://balneabilidade.ima.sc.gov.br/">IMA</a>, con mapa.', '<b>Bahía:</b> <a href="https://www.ba.gov.br/inema/">INEMA</a>.'])
        + p(`Playa Brasil junta los tres primeros todos los días, con el pronóstico: <a href="/">mapa</a> y <a href="/playas/">${LG.length} ciudades</a>.`)
        + h('Tres cosas para revisar') + ul(['<b>La fecha.</b> El control es semanal en los lugares más turísticos y más espaciado en otros.', '<b>El punto.</b> En una playa larga puede haber un tramo apto y otro impropio.', '<b>La lluvia.</b> El boletín no se entera de la tormenta de anoche.'])
        + h('Señales en la arena') + p('Un arroyo o un caño que llega al mar, agua turbia u olor a cloaca son motivo para cambiar de lugar.')
        + h('¿Se lo puedo preguntar a una IA?') + p('Sí, si consulta el dato del día. Sin eso, un asistente puede contestar con un boletín viejo. <a href="/conectar/">Conectá Playa Brasil a tu asistente</a> gratis.'),
      fuentes: ['inea', 'cetesb', 'ima'], rel: ['que-significa-praia-impropria', 'que-playas-de-brasil-estan-contaminadas', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia']},

    {id: 'se-puede-tomar-agua-de-la-canilla-en-rio-y-buzios', q: '¿Se puede tomar agua de la canilla en Río y Búzios?', titulo: '¿Se puede tomar agua de la canilla en Río y Búzios?',
      desc: 'El agua de red sale tratada, pero los tanques y cañerías de cada edificio la pueden arruinar. Para una estadía corta conviene embotellada o filtrada.',
      corta: 'El agua de red sale tratada y controlada en las dos ciudades, pero para un viaje corto conviene tomarla embotellada o filtrada. El problema suele ser el tanque o la cañería del edificio, que no podés revisar. El CDC recomienda agua envasada y cerrada cuando no hay certeza sobre la de la canilla.',
      cuerpo: h('Río de Janeiro') + p('El agua se trata y se controla antes de llegar a cada edificio. Desde ahí depende del estado del tanque (<i>caixa d’água</i>), que hay que limpiar cada seis meses. En un departamento de alquiler no tenés cómo saberlo.')
        + h('Búzios') + p('La provee Prolagos, con agua tratada de la represa de Juturnaíba. La empresa publica un informe anual de calidad y también recomienda limpiar tanque y cisterna cada seis meses.')
        + h('Qué hacer en la práctica') + ul(['Tomá agua embotellada con el cierre sano, o de un filtro o purificador mantenido.', 'Usá la misma para mamaderas y, si sos precavido, para lavarte los dientes.', 'El hielo industrial, en bolsa cerrada, es más confiable que el casero. En la playa no siempre vas a saber cuál es.', 'Bañarte con agua de la canilla no es problema: evitá tragarla.']),
      fuentes: ['cdcAgua', 'prolagos', 'publica'], rel: ['que-se-puede-comer-en-la-playa-en-rio', 'que-pasa-si-me-meto-en-una-playa-impropia', 'rio-o-buzios-donde-esta-mas-limpia-el-agua']},

    {id: 'que-se-puede-comer-en-la-playa-en-rio', q: '¿Qué se puede comer en la playa en Río sin enfermarse?', titulo: 'Qué comer en la playa en Río: qué conviene y qué evitar',
      desc: 'Conviene lo envasado, lo helado de fábrica y lo cocido en el momento. La venta ambulante de camarón, queijo coalho y churrasquinho en palito está prohibida.',
      corta: 'Conviene lo envasado de fábrica (bebidas cerradas, helados, açaí industrial, galletitas) y lo cocido en el momento en un quiosco. Evitá el camarón, el queijo coalho y el churrasquinho en palito de los ambulantes: suelen pasar horas al calor y un decreto municipal de 2025 prohíbe venderlos así en la orla de Río.',
      cuerpo: h('Qué dice la norma') + p('El Decreto Rio 56.160 de 2025 prohíbe el comercio ambulante sin permiso en la orla, incluida la venta de comida en palitos de madera, como churrasco, queijo coalho o camarón. También prohíbe parrillas, hornallas y garrafas. Igual vas a ver vendedores.')
        + h('Qué conviene') + ul(['Bebidas en lata o botella cerrada.', 'Helados y açaí con envase de fábrica.', 'Fruta que se pela, o cortada y envasada con frío.', 'Coco abierto en el momento.', 'Comida caliente recién hecha en quioscos fijos.'])
        + h('Qué conviene evitar') + ul(['Mariscos y camarones que no viste cocinar.', 'Mayonesa, cremas y sándwiches sin heladera.', 'Jugos y caipirinhas con hielo de origen dudoso.'])
        + p('Lavate las manos o usá alcohol en gel antes de comer, sobre todo si saliste del mar.'),
      fuentes: ['decreto', 'cdcAgua'], rel: ['se-puede-tomar-agua-de-la-canilla-en-rio-y-buzios', 'que-pasa-si-me-meto-en-una-playa-impropia', 'se-puede-nadar-en-copacabana-ipanema-y-leblon']},
  ].map(x => ({...x, fuentes: x.fuentes.map(k => F[k])}));
}
