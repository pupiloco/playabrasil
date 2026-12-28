// Preguntas frecuentes (/preguntas/): lo que la gente le pregunta a Google y a los asistentes de IA.
//
// Cada artículo abre con una respuesta corta que se entiende sola (es lo que se cita), sigue con el detalle y cierra con
// fuentes. Los números salen de los datos del día. Lo normativo y sanitario está escrito a mano: REVISADO dice cuándo se
// verificó por última vez contra las fuentes. Para sumar una pregunta, agregá un objeto a la lista de `preguntas`.
import {LIMITES, crudo, mil} from '../sitio/historial.js';
import {GRUPO, ESTADO, cuando} from '../sitio/criterio.js';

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
  inema: ['INEMA, calidad de las playas de Bahía', 'https://www.ba.gov.br/inema/iniciativas/qualidade-das-praias'],
  iat: ['IAT, inicio del control de verano 2026/27 en Paraná', 'https://www.parana.pr.gov.br/aen/Noticia/Verao-20262027-IAT-inicia-analise-de-balneabilidade-das-aguas-do-Parana'],
  fepam: ['Gobierno de Rio Grande do Sul, Programa Balneabilidade 2026/27', 'https://estado.rs.gov.br/governo-do-estado-da-inicio-ao-monitoramento-da-qualidade-da-agua-pelo-programa-balneabilidade-2026-2027'],
  semace: ['SEMACE, boletín semanal de Ceará con los criterios', 'https://www.ce.gov.br/semace/wp-content/uploads/sites/73/2024/10/Boletim-202410041-BOL3251187325439905130.pdf'],
  ineaDos: ['Correio da Manhã, noviembre de 2026: el INEA pasa a dos boletines por semana en Río', 'https://www.correiodamanha.com.br/nacional/sudeste/2026/11/334541-inea-amplia-divulgacao-dos-boletins-de-balneabilidade.html'],
  ineaCampos: ['INEA, historial de Campos con el criterio para mar y lagunas', 'https://www.inea.rj.gov.br/wp-content/uploads/2026/06/campos_historico-1.pdf'],
  imaAl: ['IMA de Alagoas, informe 32/2026 con los criterios', 'https://www.tnh1.com.br/media/uploads/reab-32-2026.pdf'],
  idema: ['Tribuna do Norte, criterio del IDEMA en Rio Grande do Norte', 'https://tribunadonorte.com.br/?p=883655'],
  sudema: ['A União, criterio de la SUDEMA en Paraíba', 'https://auniao.pb.gov.br/noticias/caderno_diversidade/qualidade-das-aguas-e-monitorada'],
  cprh: ['TNH1, relevamiento de la Folha con el método de la CPRH en Pernambuco', 'https://www.tnh1.com.br/noticia/nid/nenhuma-praia-de-pernambuco-esteve-o-ano-todo-propria-para-banho/'],
  adema: ['ADEMA, informe de julio de 2026 en Sergipe', 'https://adema.se.gov.br/wp-content/uploads/2026/07/praias-periodo-13-A-19-JULHO-2026.pdf'],
  es: ['Folha Vitória, criterio de los municipios de Espírito Santo', 'https://www.folhavitoria.com.br/cotidiano/vai-a-praia-veja-onde-o-mar-esta-proprio-para-banho-na-grande-vitoria/'],
  semaMa: ['Even3, estudio sobre el control de la SEMA en São Luís', 'https://static.even3.com/anais/136300.pdf'],
  praialimpa: ['PraiaLimpa, boletines por estado', 'https://praialimpa.net/'],
  ue: ['Directiva europea 2006/7/CE de aguas de baño, anexo I', 'https://www.legislation.gov.uk/eudr/2006/7/annex/I/data.pdf'],
  cetesbVal: ['CETESB, resultados microbiológicos semanales', 'https://www.cetesb.sp.gov.br/cetesb/qualidade_ambiental/agua/praias_litoraneas/resultados_microbiologicos'],
  imaVal: ['IMA, consulta de muestras por playa', 'https://balneabilidade.ima.sc.gov.br/'],
  retorno: ['Bem Paraná, los bomberos explican las corrientes de retorno', 'https://www.bemparana.com.br/noticias/parana/bombeiros-alertam-para-correntes-de-retorno-no-litoral-do-parana-saiba-como-identificar/amp/'],
  retornoES: ['A Gazeta, cómo identificar una corriente de retorno', 'https://www.agazeta.com.br/es/gv/corrente-de-retorno-entenda-o-que-e-e-como-se-livrar-de-afogamentos-1218'],
  banderas: ['Estado de Minas, qué significan las banderas de los guardavidas', 'https://www.em.com.br/emalta/?p=263343'],
  ops: ['OPS/OMS, recomendaciones para protegerse del sol', 'https://www.paho.org/es/noticias/29-12-2010-recomendaciones-oms-para-protegerse-rayos-solares'],
  uv: ['OMS, índice UV solar mundial, guía práctica', 'https://www.comunidad.madrid/sites/default/files/doc/sanidad/epid/iuv_solar_mundial_oms.pdf'],
  caru: ['CARU, vigilancia de playas del río Uruguay: informes y mapa', 'https://caru.org.uy/nuevositio/vigilancia-de-playas/'],
  osse: ['Obras Sanitarias de Mar del Plata, mapa de bañabilidad', 'https://www.osmgp.gov.ar/osse/banabilidad/'],
  pinamar: ['Fundación Ecológica Pinamar, 16/3/2026, muestreo mensual del agua de mar', 'https://www.fundacionecologicapinamar.org/post/sab%C3%ADas-que-pinamar-tiene-playas-con-est%C3%A1ndares-europeos-la-ciencia-detr%C3%A1s-de-la-bandera-azul'],
  azul: ['Bandera Azul Argentina, balnearios de la temporada 2025/26', 'https://banderaazul.org.ar/index.php/blue-flag-argentina/'],
  miramar: ['Región Mar del Plata, General Alvarado y la Autoridad del Agua', 'https://regionmardelplata.com/noticias/intendente-de-general-alvarado-confirma-calidad-del-agua-tras-reunion-con-26380'],
  ciano: ['Cianosemáforo de la Provincia de Buenos Aires', 'https://www.gba.gob.ar/cianobacterias'],
  chequeado: ['Chequeado, qué se sabe y qué no de la contaminación en las playas de Argentina', 'https://chequeado.com/el-explicador/verano-2026-que-se-sabe-y-que-no-la-contaminacion-en-las-playas-de-argentina-y-uruguay/'],
  nqn: ['NeuquénNews, 16/12/2026: 40 balnearios analizados, sin todos los resultados publicados', 'https://neuquennews.com.ar/contenido/30358/neuquen-analiza-40-balnearios-pero-aun-no-publico-todos-los-resultados'],
  plata: ['La Nación, 22/12/2024, la prohibición de bañarse en el Río de la Plata', 'https://www.lanacion.com.ar/seguridad/tragedia-en-el-vial-costero-rige-hace-50-anos-la-prohibicion-de-banarse-en-las-aguas-de-la-orilla-nid22122024/'],
  crecida: ['El Argentino, 27/12/2026, aviso de CARU por la crecida del río Uruguay', 'https://www.diarioelargentino.com.ar/locales/la-caru-advirtio-que-boca-del-gualeguaychu-colon-y-concepcion-del-uruguay-podrian-superar-el-nivel-de-evacuacion'],
  datos: ['Playa Brasil, datos del día (CETESB, IMA, PraiaLimpa y Open-Meteo)', '/api/v1/estado.json'],
};

/** c: {L, LG, de, fecha, larga, num, esc, ruta, VEREDICTO, ordenar}. Devuelve los artículos ya escritos. */
export function preguntas(c) {
  const {L, LG, LA = [], GA = [], serie, clima, i0, de, fecha, larga, num, esc, ruta, VEREDICTO, ordenar} = c;
  const p = (...x) => x.map(t => `<p>${t}</p>`).join(''), ul = x => `<ul>${x.map(t => `<li>${t}</li>`).join('')}</ul>`, h = t => `<h2>${t}</h2>`;
  const sinT = t => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const y = v => v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} y ${v.at(-1)}`, a = b => `<a href="${ruta(b)}">${esc(b.nombre)}</a>`, al = l => `<a href="/lugares/${l.id}/">${esc(l.nombre)}</a>`;
  const tabla = (cab, filas) => `<div class="scroll"><table><thead><tr>${cab.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr><th>${f[0]}</th>${f.slice(1).map(t => String(t).startsWith('<td') ? t : `<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ver = b => { const v = de(b).v; return `<td class="${v}"><b>${VEREDICTO[v]}</b></td>`; }, hoy = larga(fecha), nn = (n, s, q) => `${n} ${n === 1 ? s : q}`;
  const id = k => L.find(b => b.id === k), lug = k => LG.find(l => l.id === k), RIO = lug('rio-de-janeiro'), BUZ = lug('buzios'), BC = lug('balneario-camboriu');
  const muestra = l => larga(l.playas.reduce((m, b) => b.fecha > m ? b.fecha : m, '')), estan = v => l => l.playas.filter(b => de(b).v === v);
  const pts = l => { const o = l.playas.flatMap(b => b.puntos.map(q => q.ok)).filter(x => x != null); return {n: o.length, si: o.filter(x => x === 1).length, pc: o.length ? o.filter(x => x === 1).length / o.length * 100 : 0}; };
  const no = L.filter(b => de(b).v === 'no'), noRio = estan('no')(RIO), peor = LG.map(l => ({l, n: estan('no')(l).length})).filter(x => x.n).sort((x, z) => z.n - x.n);
  const rk = LG.map(l => ({l, ...pts(l)})).filter(x => x.n >= 4).sort((x, z) => z.pc - x.pc || z.n - x.n), cien = rk.filter(x => x.pc === 100), pR = pts(RIO), pB = pts(BUZ), pc = x => `${num(x, 0)}%`;
  const tres = ['copacabana', 'ipanema', 'leblon'].map(id);
  const calmas = L.filter(b => b.norma === 'RJ' && b.exposicion === 'reparada').map(b => ({b, e: de(b)})).sort(ordenar), calmasSi = calmas.filter(x => x.e.v === 'si').map(x => x.b);
  const central = BC?.playas.find(b => /central/i.test(b.nombre)), eC = central && de(central), otrasBC = BC?.playas.filter(b => b !== central) ?? [];

  // ---- cuentas sobre las muestras guardadas ----
  const M = L.flatMap(b => b.puntos.flatMap(q => serie(b, q).filter(m => m[2] != null).map(m => ({b, f: m[0], v: crudo(m[2]), ll: m[3], mal: crudo(m[2]) > LIMITES[b.norma][0]})))), pct = v => v.length ? v.filter(x => x.mal).length / v.length * 100 : 0, med = v => [...v].sort((x, z) => x.v - z.v)[Math.floor(v.length / 2)]?.v;
  const lluvia = [0, 1, 2, 3].map(k => M.filter(x => x.b.uf === 'SC' && x.ll === k)), MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mes = MES.map((n, i) => ({n, v: M.filter(x => x.b.uf === 'SP' && +x.f.slice(5, 7) === i + 1)})).filter(x => x.v.length > 300), mesO = [...mes].sort((x, z) => pct(x.v) - pct(z.v));
  const an = b => b.anual, limpia = b => an(b) && an(b).sobre === 0 && an(b).n >= 25, limpias = L.filter(limpia).sort((x, z) => an(z).n - an(x).n || x.nombre.localeCompare(z.nombre)), dentro = b => (1 - an(b).sobre / an(b).n) * 100;
  const ciudad = l => { const v = l.playas.filter(an); const n = v.reduce((q, b) => q + an(b).n, 0), m = v.reduce((q, b) => q + an(b).sobre, 0); const c = l.playas.flatMap(b => b.puntos.flatMap(q => serie(b, q).filter(x => x[1] != null && x[0] >= haceUno))); return {l, n, m, pc: n ? (1 - m / n) * 100 : null, apta: c.length ? c.reduce((q, x) => q + x[1], 0) / c.length * 100 : null}; };
  const haceUno = new Date(Date.parse(fecha + 'T12:00Z') - 365 * 864e5).toISOString().slice(0, 10);
  const comparar = ks => ks.map(lug).filter(Boolean).map(ciudad).filter(x => x.n).sort((x, z) => z.pc - x.pc), filaC = x => [al(x.l), pc(x.pc), pc(x.apta), mil(x.n), `${estan('si')(x.l).length + estan('ojo')(x.l).length} de ${x.l.playas.length}`];
  const mejores = (l, n) => l.playas.filter(b => an(b)).sort((x, z) => dentro(z) - dentro(x) || an(z).n - an(x).n).slice(0, n), filaB = b => [a(b), pc(dentro(b)), an(b).n, mil(an(b).max[1]), ver(b)];
  const FLO = lug('florianopolis'), scT = comparar(['bombinhas', 'itapema', 'porto-belo', 'balneario-camboriu']), spT = comparar(['ubatuba', 'ilhabela', 'sao-sebastiao', 'caraguatatuba', 'guaruja']);
  const temp = [['Búzios', 'buzios'], ['Río de Janeiro', 'rio-de-janeiro'], ['Ubatuba', 'ubatuba'], ['Guarujá', 'guaruja'], ['Bombinhas', 'bombinhas'], ['Florianópolis', 'florianopolis'], ['Imbituba', 'imbituba'], ['Salvador', 'salvador-ba'], ['Fortaleza', 'fortaleza-ce'], ['Porto de Galinhas', 'ipojuca-pe']].map(([n, k]) => ({n, l: lug(k), t: lug(k) && de(lug(k).playas[0]).agua})).filter(x => x.t != null).sort((x, z) => z.t - x.t);
  const solRio = de(RIO.playas[0]).dia, min = t => +t.slice(0, 2) * 60 + +t.slice(3), hm = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`, medio = solRio?.sol ? (min(solRio.sol[0]) + min(solRio.sol[1])) / 2 : 715;
  const RB = L.filter(b => b.norma === 'RJ').map(b => ({b, e: de(b)})).sort(ordenar), opc = ids => ids.map(id).filter(Boolean).map(b => `${a(b)} (${VEREDICTO[de(b).v].toLowerCase()})`).join(', ');
  const desde = 'enero de 2025';
  // Con todos los estados cargados, los textos hablan de Brasil; si faltan, de los tres primeros
  const TODO = L.some(b => GRUPO.NE.includes(b.norma)), nE = new Set(L.map(b => b.uf)).size, DE = TODO ? `${nE} estados de Brasil` : 'Río, Búzios, San Pablo y Santa Catarina', varios = (v, n = 8) => v.length > n ? `${v.slice(0, n).join(', ')} y ${v.length - n} más` : y(v);
  const NE = L.filter(b => GRUPO.NE.includes(b.norma)), neS = GRUPO.NE.map(k => { const v = NE.filter(b => b.norma === k), o = v.flatMap(b => b.puntos.map(q => q.ok)).filter(x => x != null); return {k, v, n: o.length, si: o.filter(x => x === 1).length, f: v.reduce((m, b) => b.fecha > m ? b.fecha : m, '')}; }).filter(x => x.n).sort((x, z) => z.si / z.n - x.si / x.n), neNo = NE.filter(b => de(b).v === 'no');
  const FAMOSAS = [['Jericoacoara, Ceará', /^jericoacoara/, 'CE'], ['Canoa Quebrada, Ceará', /^canoa quebrada/, 'CE'], ['Cumbuco, Ceará', /^cumbuco/, 'CE'], ['Praia do Futuro, Fortaleza', /^praia do futuro/, 'CE'], ['Tambaú, João Pessoa', /tambau/, 'PB'], ['Boa Viagem, Recife', /boa viagem/, 'PE'], ['Porto de Galinhas, Pernambuco', /porto de galinhas/, 'PE'], ['Praia dos Carneiros, Pernambuco', /carneiros/, 'PE'], ['Maragogi, Alagoas', /maragogi/, 'AL'], ['São Miguel dos Milagres, Alagoas', /milagres/, 'AL'], ['Pajuçara, Maceió', /pajucara/, 'AL'], ['Ponta Verde, Maceió', /ponta verde/, 'AL'], ['Praia do Francês, Alagoas', /frances/, 'AL'], ['Atalaia, Aracaju', /atalaia/, 'SE'], ['Praia do Forte, Bahía', /^praia do forte/, 'BA'], ['Porto da Barra, Salvador', /porto da barra/, 'BA'], ['Morro de São Paulo, Segunda Praia', /^2a? ?praia de morro|segunda praia/, 'BA'], ['Itacaré, Bahía', /^(concha|itacare)$/, 'BA'], ['Trancoso (Nativos), Bahía', /^nativos/, 'BA'], ["Arraial d'Ajuda, Bahía", /mucuge|pitinga|araca/, 'BA']]
    .map(([n, q, k]) => ({n, b: NE.find(b => b.norma === k && q.test(sinT(b.nombre)))})).filter(x => x.b);

  const arCaru = LA.filter(b => b.origen === 'caru'), arMdp = LA.filter(b => b.origen === 'mdp'), arPub = LA.filter(b => b.origen === 'pub'), arPlata = LA.filter(b => b.origen === 'costa' && b.exposicion === 'río'), arMar = LA.filter(b => b.origen === 'costa' && b.exposicion !== 'río').sort((x, z) => z.puntos[0].ll[0] - x.puntos[0].ll[0]), aL = b => `<a href="${ruta(b)}">${esc(b.nombre)}</a>`;
  const arFila = b => [aL(b), esc(b.municipio), ver(b), esc(de(b).motivos.join('; '))], arOk = arMdp.filter(b => b.puntos[0].ok === 1).length, arMal = arCaru.filter(b => de(b).v === 'no'), arNd = arCaru.filter(b => de(b).v === 'nd');

  return [
...(LA.length ? [{id: 'que-playas-de-argentina-estan-aptas-para-banarse', datos: true, q: '¿Qué playas de Argentina están aptas para bañarse?', titulo: 'Playas de Argentina aptas para bañarse hoy',
      desc: `Río Uruguay, Mar del Plata, costa bonaerense, lago Lácar y más: qué dice el último control de agua al ${hoy}, y qué lugares no publican nada.`,
      corta: `No hay un control nacional publicado, así que depende del lugar. Al ${hoy}, ${arMdp.length ? `en Mar del Plata ${arOk === arMdp.length ? `las ${arOk} playas del mapa municipal tienen calidad buena o excelente` : `${arOk} de las ${arMdp.length} playas del mapa municipal tienen calidad buena o excelente`}. ` : ''}${arCaru.length ? `En el río Uruguay, ${arMal.length} de las ${arCaru.length} playas argentinas que controla CARU pasan el valor guía de enterococos o de E. coli, o tienen alerta por algas${arNd.length ? `, y en ${arNd.length} no hay una muestra vigente` : ''}. ` : ''}En el Río de la Plata, de Tigre a Berisso, está prohibido bañarse.`,
      cuerpo: (arCaru.length ? h('Río Uruguay') + tabla(['Playa', 'Ciudad', 'Hoy', 'Por qué'], [...arCaru].sort((x, z) => ordenar({b: x, e: de(x)}, {b: z, e: de(z)})).map(arFila))
          + p('CARU publica los valores, no un “apto”. Los comparamos con el valor guía: la media geométrica de las últimas 5 muestras no puede pasar de 35 enterococos ni de 200 E. coli cada 100 ml.')
          + (fecha <= '2027-01-10' ? p('El río viene crecido: el 27 de diciembre CARU avisó que Colón, Concepción del Uruguay y la boca del Gualeguaychú podían pasar el nivel de evacuación. Averiguá antes de viajar si la playa está abierta.') : '') : '')
        + (arMdp.length ? h('Mar del Plata') + tabla(['Playa', 'Hoy', 'Por qué'], arMdp.map(b => [aL(b), ver(b), esc(de(b).motivos.join('; '))])) + p(`${cuando(arMdp[0])}Obras Sanitarias publica una categoría por playa, sin el valor ni el día de la muestra.`) : '')
        + (arMar.length ? h('El resto de la costa atlántica bonaerense') + p(`Para estas ${arMar.length} playas no encontramos un análisis de agua publicado. Sí tenemos olas, viento, marea y clima de cada día.`) + tabla(['Playa', 'Partido', 'Olas hoy', 'Agua', 'Qué se sabe'], arMar.map(b => [aL(b), esc(b.municipio), `${num(de(b).ola)} m`, `${num(de(b).agua, 0)} °C`, esc(b.texto) || 'Nada publicado sobre el agua']))
          + p('La Fundación Ecológica Pinamar toma muestras todos los meses para el programa Bandera Azul. El sello pide agua de calidad excelente, pero se da por temporada: no dice cómo está el agua hoy.') : '')
        + (arPlata.length ? h('Río de la Plata') + tabla(['Playa', 'Partido', 'Hoy', 'Por qué'], arPlata.map(arFila)) + p('El riesgo por cianobacterias sale del Cianosemáforo de la Provincia, que se actualiza cada semana. Que dé “sin riesgo” no quiere decir que el agua esté apta: no mide bacterias de cloaca.') : '')
        + h('Otros lugares, según comunicados y prensa') + tabla(['Playa', 'Ciudad', 'Hoy', 'Por qué', 'Fuente'], arPub.map(b => [...arFila(b), `<a href="${esc(b.url)}">${esc(b.fuente)}</a>`]))
        + h('Dónde no encontramos resultados de esta temporada') + ul(['<b>Río Negro:</b> la provincia toma muestras en ríos y lagos, pero no encontramos los resultados de este verano.', '<b>Neuquén:</b> analizó 40 balnearios y no publicó la lista completa.', '<b>Chubut:</b> Puerto Madryn y Playa Unión.', '<b>Resto del país:</b> ríos y diques de Córdoba, San Luis, Salta y otras provincias.'])
        + p('Que no haya dato no quiere decir que el agua esté mal. Preguntá en el municipio y a los guardavidas.')
        + h('El límite no es el mismo que en Brasil') + p('En el río Uruguay y en la provincia de Buenos Aires el valor guía es de 35 enterococos cada 100 ml, como promedio de 5 muestras. En Brasil, una playa pasa a impropia con dos muestras de más de 100 entre las últimas 5, o con una de más de 400. Una misma playa podría dar mal acá y bien allá.'),
      fuentes: ['caru', 'osse', 'ciano', 'chequeado', 'pinamar', 'azul', 'miramar', 'nqn', 'plata', ...(fecha <= '2027-01-10' ? ['crecida'] : []), 'conama'], rel: ['que-valor-de-enterococos-o-e-coli-es-peligroso', 'que-pasa-si-me-meto-en-una-playa-impropia', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia']}] : []),

    {id: 'como-elegir-una-playa-en-rio-y-buzios', datos: true, q: '¿Cómo elegir a qué playa ir en Río y Búzios?', titulo: 'Cómo elegir a qué playa ir en Río y Búzios',
      desc: `Primero el agua, después el mar y al final el plan. Mejores opciones del ${hoy}: ${y(RB.slice(0, 3).map(x => x.b.nombre))}.`,
      corta: `Mirá en este orden: que el agua esté apta en el último control, que no haya llovido fuerte en 24 horas, que el oleaje sea el que buscás y recién después el ambiente. Para el ${hoy}, las mejor ubicadas son ${y(RB.slice(0, 5).map(x => x.b.nombre))}.`,
      cuerpo: h('Según lo que busques') + ul([`<b>Mar calmo, chicos o nadar tranquilo:</b> ${opc(['ferradura', 'azeda', 'tartaruga', 'vermelha'])}.`, `<b>Olas y surf:</b> ${opc(['prainha', 'arpoador', 'geriba', 'brava'])}.`, `<b>Naturaleza y pocos edificios:</b> ${opc(['grumari', 'prainha', 'reserva', 'tucuns'])}.`, `<b>Snorkel:</b> ${opc(['joaofernandes', 'tartaruga'])}.`, `<b>Servicios y movimiento:</b> ${opc(['copacabana', 'ipanema', 'geriba'])}.`, `<b>La foto, sin meterse:</b> ${opc(['botafogo', 'urca', 'flamengo'])}.`])
        + h('Cinco preguntas antes de salir') + ul(['<b>¿Está apta?</b> Fijate el tramo, no solo la playa.', '<b>¿De cuándo es la muestra?</b> Más de tres semanas ya dice poco.', '<b>¿Llovió?</b> Con lluvia fuerte, 24 horas sin mar.', '<b>¿Cómo está el mar?</b> Con olas de más de 1,5 m conviene mirar desde la arena si no nadás bien.', '<b>¿A qué hora?</b> Temprano hay menos gente, menos viento en general y menos UV.'])
        + p('El <a href="/">mapa</a> junta todo eso en un color y un puntaje por playa, para hoy y los próximos 7 días.'),
      fuentes: ['datos', 'guia', 'cetesb'], rel: ['playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', 'rio-o-buzios-donde-esta-mas-limpia-el-agua', 'a-que-hora-conviene-ir-a-la-playa-en-brasil']},

    {id: 'que-mide-cada-estado-para-decir-si-una-playa-esta-apta', q: '¿Qué mide cada estado de Brasil para decir si una playa está apta?', titulo: 'Qué mide cada estado de Brasil para declarar apta una playa',
      desc: 'Río, San Pablo y Maranhão miden enterococos; Santa Catarina y Bahía, E. coli; Ceará y Pernambuco, coliformes. Límites de cada estado.',
      corta: 'Todos siguen la norma nacional CONAMA 274, pero no miden lo mismo. San Pablo, Maranhão y la ciudad de Río miden enterococos. Santa Catarina, Bahía, Alagoas, Paraná y Rio Grande do Sul miden Escherichia coli. Ceará, Rio Grande do Norte, Paraíba, Pernambuco, Sergipe y Espírito Santo miden coliformes termotolerantes. Las tres son bacterias que delatan cloaca, y la calificación mira las últimas cinco muestras.',
      cuerpo: h('Estado por estado') + tabla(['Estado', 'Qué mide', 'Límite y tope', 'Frecuencia'], [
          ['Río de Janeiro (INEA)', 'Enterococos', '100 / 400', '<td class="tx">Dos boletines por semana en las zonas sur y sudoeste de la capital, desde noviembre de 2026</td>'],
          ['San Pablo (CETESB)', 'Enterococos', '100 / 400', '<td class="tx">Semanal; algunas playas poco visitadas, mensual</td>'],
          ['Santa Catarina (IMA)', 'E. coli', '800 / 2.000', '<td class="tx">Semanal de octubre a marzo; más espaciada el resto del año</td>'],
          ['Bahía (INEMA)', 'E. coli', '800 / 2.000', '<td class="tx">Boletines por tramo de costa</td>'],
          ['Paraná (IAT)', 'E. coli', '800 / 2.000', '<td class="tx">Semanal en verano, los viernes</td>'],
          ['Rio Grande do Sul (FEPAM)', 'E. coli', '800 / 2.000', '<td class="tx">Semanal en verano</td>'],
          ['Alagoas (IMA)', 'E. coli', '800 / 2.000', '<td class="tx">Semanal</td>'],
          ['Ceará (SEMACE)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Semanal en Fortaleza; más espaciada en el resto</td>'],
          ['Rio Grande do Norte (IDEMA)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Semanal, con más puntos en verano</td>'],
          ['Paraíba (SUDEMA)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Semanal</td>'],
          ['Pernambuco (CPRH)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Semanal</td>'],
          ['Sergipe (ADEMA)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Semanal</td>'],
          ['Espírito Santo (cada municipio)', 'Coliformes termotolerantes', '1.000 / 2.500', '<td class="tx">Depende del municipio</td>'],
          ['Maranhão (SEMA)', 'Enterococos', '100 / 400', '<td class="tx">Laudos periódicos en la isla de São Luís</td>']])
        + p('En el interior del estado de Río, el INEA usa coliformes o enterococos según el lugar.')
        + p('Todos los valores son cada 100 ml de agua: primero el límite para cada muestra, después el tope para la última. Los límites de E. coli y coliformes son los de la norma nacional.')
        + h('Cómo se usa el límite') + p('Una playa es impropia si pasa cualquiera de estas dos cosas:') + ul(['la última muestra supera el tope;', 'dos o más de las últimas cinco superan el límite. La norma lo dice al revés: es apta si el 80% o más está dentro.'])
        + p('También puede declararse impropia por un derrame, una floración de algas tóxicas u otro riesgo, aunque las bacterias den bien.')
        + h('¿Es una norma exigente?') + p('Es parecida a la europea, pero no se comparan directo. La Unión Europea clasifica el agua de mar por el conjunto de varias temporadas: “excelente” hasta 100 enterococos y “buena” hasta 200, en el 95% de las muestras. Brasil decide semana a semana.')
        + h('Qué no mide ninguno') + p('Ni la basura, ni la transparencia, ni los químicos, ni las medusas, ni si el mar está peligroso. Agua cristalina puede estar impropia, y agua turbia por arena puede estar apta.'),
      fuentes: ['conama', 'inea', 'ineaDos', 'ineaCampos', 'cetesb', 'ima', 'inema', 'iat', 'fepam', 'imaAl', 'semace', 'idema', 'sudema', 'cprh', 'adema', 'es', 'semaMa', 'ue'], rel: ['que-valor-de-enterococos-o-e-coli-es-peligroso', 'que-significa-praia-impropria', 'como-saber-si-una-playa-de-brasil-esta-apta']},

    {id: 'que-valor-de-enterococos-o-e-coli-es-peligroso', q: '¿Qué valor de enterococos o E. coli es peligroso en el mar?', titulo: '¿Qué valor de enterococos o E. coli es peligroso?',
      desc: 'En Brasil, más de 100 enterococos u 800 E. coli cada 100 ml es una alerta; más de 400 o 2.000 vuelve impropia la playa. Cómo leer una muestra.',
      corta: 'Cada 100 ml de agua, en Brasil, hasta 100 enterococos u 800 E. coli está dentro de lo permitido. Una muestra por encima es una alerta. Más de 400 enterococos o 2.000 E. coli vuelve impropia la playa con esa sola muestra. No hay un número que garantice que no te enfermes: a más bacterias, más riesgo.',
      cuerpo: h('Cómo leer un valor') + tabla(['Enterococos', 'E. coli', 'Qué significa'], [['0 a 25', '0 a 200', '<td class="tx">Excelente, si se mantiene en el 80% de las muestras</td>'], ['26 a 50', '201 a 400', '<td class="tx">Muy buena</td>'], ['51 a 100', '401 a 800', '<td class="tx">Satisfactoria</td>'], ['101 a 400', '801 a 2.000', '<td class="tx">Alerta: con dos así entre las últimas cinco, impropia</td>'], ['Más de 400', 'Más de 2.000', '<td class="tx">Impropia de inmediato</td>']])
        + h('Qué son') + p('Son bacterias que viven en el intestino de personas y animales. No siempre enferman por sí mismas: se miden porque, si están, es probable que también haya virus y otras bacterias que sí. Los enterococos aguantan más en agua salada, por eso Río y San Pablo los usan para el mar.')
        + h('¿Se pueden comparar los dos?') + p('No directo. Un 300 de E. coli en Florianópolis está bien y un 300 de enterococos en Ubatuba es una alerta. Compará cada valor con su límite.')
        + h('¿Una muestra alta aislada importa?') + p(`Es común. En nuestros registros desde ${desde}, ${num(pct(M.filter(x => x.b.uf === 'SP')), 0)}% de las muestras de San Pablo pasó de 100 enterococos y ${num(pct(M.filter(x => x.b.uf === 'SC')), 0)}% de las de Santa Catarina pasó de 800 E. coli. Importa más la serie: por eso cada playa tiene su historial.`)
        + h('¿El agua transparente está limpia?') + p('No necesariamente. Las bacterias no se ven. Y al revés, el agua marrón cerca de un río puede ser solo arena, aunque después de una lluvia conviene desconfiar.'),
      fuentes: ['conama', 'cetesb', 'inea', 'ima', 'datos'], rel: ['que-mide-cada-estado-para-decir-si-una-playa-esta-apta', 'que-pasa-si-me-meto-en-una-playa-impropia', 'que-playas-de-brasil-estan-limpias-todo-el-ano']},

    {id: 'que-playas-de-brasil-estan-limpias-todo-el-ano', datos: true, q: '¿Qué playas de Brasil están limpias todo el año?', titulo: 'Playas de Brasil limpias todo el año, según las muestras',
      desc: `${limpias.length} playas de San Pablo y Santa Catarina no tuvieron ninguna muestra sobre el límite en 12 meses. Lista con cantidad de muestras.`,
      corta: `${limpias.length} playas de San Pablo y Santa Catarina no tuvieron ni una muestra por encima del límite en los últimos 12 meses, con 25 muestras o más. Entre ellas, ${y(limpias.slice(0, 6).map(b => `${b.nombre} (${b.municipio})`))}. Son datos de CETESB e IMA hasta el ${hoy}.`,
      cuerpo: h('La lista') + tabla(['Playa', 'Ciudad', 'Muestras', 'La más alta', 'Hoy'], limpias.map(b => [a(b), esc(b.municipio), an(b).n, mil(an(b).max[1]), ver(b)]))
        + h('Qué tienen en común') + p('Varias están lejos de los centros urbanos grandes o dan a mar abierto. Que no hayan pasado el límite en un año no es garantía: una tormenta puede cambiarlo.')
        + h('¿Y en Río y Búzios?') + p(`Los boletines del INEA que leemos traen la calificación sin el valor medido, así que no entran en esta lista. Por calificación, en el verano 2025/26 dieron aptas en todos los controles ${y(L.filter(b => b.norma === 'RJ' && b.verano === 100).map(b => b.nombre))}.`),
      fuentes: ['cetesbVal', 'imaVal', 'datos'], rel: ['que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'playas-mas-limpias-de-florianopolis', 'en-que-mes-esta-mas-limpia-el-agua-en-brasil']},

    ...(FLO ? [{id: 'playas-mas-limpias-de-florianopolis', datos: true, q: '¿Cuáles son las playas más limpias de Florianópolis?', titulo: 'Las playas más limpias de Florianópolis, con datos del IMA',
      desc: `Por las muestras de 12 meses: ${y(mejores(FLO, 4).map(b => b.nombre.replace('Praia ', '')))}. Ranking completo y las que conviene evitar.`,
      corta: `Por las muestras de los últimos 12 meses, ${y(mejores(FLO, 6).map(b => b.nombre))} son las que más veces dieron dentro del límite. Hoy, ${estan('no')(FLO).length} de las ${FLO.playas.length} playas controladas en Florianópolis están impropias en todos sus puntos.`,
      cuerpo: h('Ranking de 12 meses') + tabla(['Playa', 'Dentro del límite', 'Muestras', 'La más alta', 'Hoy'], mejores(FLO, 25).map(filaB))
        + h('Las que peor vienen') + tabla(['Playa', 'Dentro del límite', 'Muestras', 'La más alta', 'Hoy'], FLO.playas.filter(b => an(b)).sort((x, z) => dentro(x) - dentro(z)).slice(0, 8).map(filaB))
        + h('Cómo leerlo') + p('“Dentro del límite” es la parte de las muestras con hasta 800 E. coli cada 100 ml. Las playas largas suman varios puntos, así que un solo desagüe les baja el promedio: abrí la playa y mirá el punto que te queda cerca.')
        + p(`Todas, con el estado de hoy: ${al(FLO)}.`),
      fuentes: ['imaVal', 'datos'], rel: ['bombinhas-itapema-porto-belo-o-camboriu', 'que-playas-de-brasil-estan-limpias-todo-el-ano', 'que-temperatura-tiene-el-mar-en-brasil']}] : []),

    ...(scT.length > 2 ? [{id: 'bombinhas-itapema-porto-belo-o-camboriu', datos: true, q: '¿Bombinhas, Itapema, Porto Belo o Camboriú: dónde está más limpia el agua?', titulo: '¿Bombinhas, Itapema, Porto Belo o Camboriú? El agua',
      desc: `Muestras dentro del límite en 12 meses: ${scT.map(x => `${x.l.nombre} ${pc(x.pc)}`).join(', ')}.`,
      corta: `${scT[0].l.nombre}. En los últimos 12 meses, el ${pc(scT[0].pc)} de sus muestras dio dentro del límite, contra ${y(scT.slice(1).map(x => `${pc(x.pc)} en ${x.l.nombre}`))}. Son datos del IMA hasta el ${hoy}. Dentro de cada ciudad la diferencia entre playas es grande.`,
      cuerpo: h('Comparación') + tabla(['Ciudad', 'Muestras dentro del límite', 'Veces calificada apta', 'Muestras', 'Playas para ir hoy'], scT.map(filaC))
        + scT.map(x => h(`Las mejores de ${esc(x.l.nombre)}`) + tabla(['Playa', 'Dentro del límite', 'Muestras', 'La más alta', 'Hoy'], mejores(x.l, 5).map(filaB))).join('')
        + p('Las dos columnas no coinciden porque una muestra mala pesa cinco semanas en la calificación. El porcentaje de la ciudad suma todas sus muestras: las playas con más puntos de control pesan más.'),
      fuentes: ['imaVal', 'datos'], rel: ['se-puede-nadar-en-balneario-camboriu', 'playas-mas-limpias-de-florianopolis', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia']}] : []),

    ...(spT.length > 2 ? [{id: 'ubatuba-ilhabela-sao-sebastiao-o-guaruja', datos: true, q: '¿Ubatuba, Ilhabela, São Sebastião o Guarujá: dónde está más limpia el agua?', titulo: '¿Ubatuba, Ilhabela, São Sebastião o Guarujá? El agua',
      desc: `Muestras dentro del límite en 12 meses: ${spT.slice(0, 4).map(x => `${x.l.nombre} ${pc(x.pc)}`).join(', ')}.`,
      corta: `${spT[0].l.nombre}. En los últimos 12 meses, el ${pc(spT[0].pc)} de sus muestras dio hasta 100 enterococos, contra ${y(spT.slice(1).map(x => `${pc(x.pc)} en ${x.l.nombre}`))}. Son datos de CETESB hasta el ${hoy}. En São Sebastião está Maresias.`,
      cuerpo: h('Comparación') + tabla(['Ciudad', 'Muestras dentro del límite', 'Veces calificada apta', 'Muestras', 'Playas para ir hoy'], spT.map(filaC))
        + spT.map(x => h(`Las mejores de ${esc(x.l.nombre)}`) + tabla(['Playa', 'Dentro del límite', 'Muestras', 'La más alta', 'Hoy'], mejores(x.l, 5).map(filaB))).join(''),
      fuentes: ['cetesbVal', 'datos'], rel: ['que-playas-de-brasil-estan-limpias-todo-el-ano', 'en-que-mes-esta-mas-limpia-el-agua-en-brasil', 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia']}] : []),

    {id: 'en-que-mes-esta-mas-limpia-el-agua-en-brasil', datos: true, q: '¿En qué mes está más limpia el agua en las playas de Brasil?', titulo: '¿En qué mes está más limpia el agua en Brasil?',
      desc: `En San Pablo, ${mesO[0].n} fue el mejor mes y ${mesO.at(-1).n} el peor, según ${mil(mes.reduce((q, x) => q + x.v.length, 0))} muestras de CETESB. Tabla mes a mes.`,
      corta: `En las playas de San Pablo, el mejor mes fue ${mesO[0].n}: solo el ${pc(pct(mesO[0].v))} de las muestras pasó el límite. El peor fue ${mesO.at(-1).n}, con ${pc(pct(mesO.at(-1).v))}. Sale de ${mil(mes.reduce((q, x) => q + x.v.length, 0))} muestras de CETESB desde ${desde}. Son menos de dos años de datos: es una referencia, no una regla.`,
      cuerpo: h('Mes a mes en San Pablo') + tabla(['Mes', 'Muestras sobre el límite', 'Muestras'], mes.map(x => [x.n[0].toUpperCase() + x.n.slice(1), pc(pct(x.v)), mil(x.v.length)]))
        + h('Por qué usamos San Pablo') + p('Es el único estado de los que seguimos que mide casi todas sus playas todas las semanas del año. Santa Catarina mide mucho menos fuera de temporada y de Río solo tenemos la calificación.')
        + h('¿Entonces enero es mala época?') + p(`No por el agua: en enero pasó el límite el ${pc(pct(mes.find(x => x.n === 'enero')?.v ?? []))} de las muestras. Más que el mes, mirá la semana: en Santa Catarina, donde se anota la lluvia de cada muestra, el agua empeora mucho cuando llueve fuerte.`),
      fuentes: ['cetesbVal', 'datos'], rel: ['cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia', 'que-playas-de-brasil-estan-limpias-todo-el-ano', 'que-temperatura-tiene-el-mar-en-brasil']},

    {id: 'que-temperatura-tiene-el-mar-en-brasil', datos: true, q: '¿Qué temperatura tiene el mar en Brasil hoy?', titulo: 'Temperatura del mar en Brasil hoy: Río, Búzios, Floripa',
      desc: `${temp.slice(0, 4).map(x => `${x.n}, ${num(x.t, 0)} °C`).join('; ')}. Actualizado el ${hoy}.`,
      corta: `Al ${hoy}, el modelo marca ${y(temp.map(x => `${num(x.t, 0)} °C en ${x.n}`))}. Como referencia, desde 23 °C la mayoría se queda un rato en el agua sin problema.`,
      cuerpo: h('Hoy, de más cálida a más fría') + tabla(['Ciudad', 'Agua', 'Olas'], temp.map(x => [al(x.l), `${num(x.t)} °C`, `${num(de(x.l.playas[0]).ola)} m`]))
        + h('¿Por qué Búzios puede ser más fría que Río?') + p('Porque está cerca de Cabo Frio, donde el viento del nordeste empuja el agua de superficie mar adentro y sube agua fría del fondo. Con varios días de viento, la temperatura puede caer varios grados.')
        + p('El valor sale del modelo de Open-Meteo para el mar cercano. En una bahía baja puede haber uno o dos grados más.'),
      fuentes: ['datos'], rel: ['rio-o-buzios-donde-esta-mas-limpia-el-agua', 'como-elegir-una-playa-en-rio-y-buzios', 'en-que-mes-esta-mas-limpia-el-agua-en-brasil']},

    {id: 'como-saber-si-el-mar-esta-peligroso-para-nadar', q: '¿Cómo saber si el mar está peligroso para nadar?', titulo: 'Cómo saber si el mar está peligroso para nadar',
      desc: 'Banderas de los guardavidas en Brasil, cómo reconocer una corriente de retorno y qué hacer si te arrastra.',
      corta: 'Mirá la bandera del puesto de guardavidas y preguntá dónde bañarte. Desconfiá de una franja sin rompiente entre dos zonas de olas: suele ser una corriente de retorno. Si te lleva, no nades en contra. Flotá, pedí ayuda con el brazo y salí nadando paralelo a la playa.',
      cuerpo: h('Qué significan las banderas') + ul(['<b>Verde:</b> riesgo bajo. No quiere decir sin riesgo.', '<b>Amarilla:</b> riesgo medio.', '<b>Roja:</b> riesgo alto.', '<b>Lila:</b> medusas o aguas vivas.', '<b>Negra en el puesto:</b> no hay guardavidas.', '<b>Rojas clavadas en la arena:</b> ahí hay una corriente. No entres en ese tramo.', '<b>Roja y amarilla:</b> zona vigilada.'])
        + p('Los colores pueden variar entre estados. Ante la duda, preguntá.')
        + h('Cómo reconocer una corriente de retorno') + ul(['Una franja donde las olas no rompen, entre dos donde sí.', 'Agua que se mueve hacia adentro, a veces más oscura o con espuma y arena.', 'Cerca de piedras, morros, espigones y desembocaduras es más común.'])
        + h('Si te arrastra') + ul(['No nades contra la corriente: te cansa y no avanzás.', 'Flotá y levantá un brazo para pedir ayuda.', 'Si podés, nadá paralelo a la playa hasta donde rompen olas y volvé por ahí.', 'Si ves a alguien en problemas, avisá al guardavidas o llamá al 193. No entres a buscarlo sin un elemento que flote.'])
        + h('¿Y las olas?') + p('En Playa Brasil, desde 1,5 m estimados la playa pasa a “Con cuidado”. Con chicos, el límite razonable es mucho menor.'),
      fuentes: ['banderas', 'retorno', 'retornoES'], rel: ['playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', 'como-elegir-una-playa-en-rio-y-buzios', 'a-que-hora-conviene-ir-a-la-playa-en-brasil']},

    {id: 'a-que-hora-conviene-ir-a-la-playa-en-brasil', datos: true, q: '¿A qué hora conviene ir a la playa en Brasil?', titulo: '¿A qué hora conviene ir a la playa en Brasil?',
      desc: `Antes de las ${hm(Math.round((medio - 120) / 30) * 30)} o después de las ${hm(Math.round((medio + 120) / 30) * 30)}. Índice UV de hoy en Río: ${num(solRio?.uv, 0)}. Por qué importa y qué cambia con el viento.`,
      corta: `Antes de las ${hm(Math.round((medio - 120) / 30) * 30)} o después de las ${hm(Math.round((medio + 120) / 30) * 30)}. El sol más fuerte es el de las dos horas antes y después del mediodía solar, que hoy en Río cae a las ${hm(medio)}. El ${hoy} el índice UV llega a ${num(solRio?.uv, 0)}; la OMS recomienda protegerse desde 3.`,
      cuerpo: h('Hoy') + tabla(['Ciudad', 'Amanece', 'Atardece', 'UV máximo', 'Ráfagas'], ['rio-de-janeiro', 'buzios', 'ubatuba', 'florianopolis'].map(lug).filter(Boolean).map(l => { const d = de(l.playas[0]).dia; return [al(l), d?.sol?.[0] ?? 's/d', d?.sol?.[1] ?? 's/d', num(d?.uv, 0), `${num(d?.rafagas, 0)} km/h`]; }))
        + h('Qué significa el índice UV') + tabla(['Índice', 'Nivel'], [['0 a 2', 'bajo'], ['3 a 5', 'moderado'], ['6 a 7', 'alto'], ['8 a 10', 'muy alto'], ['11 o más', 'extremo']])
        + p('Con 8 o más, sombra al mediodía, remera, sombrero y protector que se repone cada dos horas y al salir del agua. Nublado también quema.')
        + h('¿Y el agua, a qué hora está más limpia?') + p('No hay mediciones por hora: las muestras se toman una vez por semana. Lo que sí sirve es fijarse si llovió y no bañarse cerca de desagües ni arroyos.')
        + h('¿Y el viento?') + p('En Búzios y en la costa abierta el viento suele crecer a la tarde. Si querés mar planchado, andá a la mañana o elegí una playa reparada.'),
      fuentes: ['uv', 'ops', 'datos'], rel: ['como-elegir-una-playa-en-rio-y-buzios', 'como-saber-si-el-mar-esta-peligroso-para-nadar', 'playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios']},

    {id: 'que-playas-de-brasil-estan-contaminadas', datos: true, q: '¿Qué playas de Brasil están contaminadas hoy?', titulo: 'Playas contaminadas en Brasil hoy: lista por ciudad',
      desc: `${no.length} de ${L.length} playas de ${DE} tienen agua impropia al ${hoy}. Lista por ciudad.`,
      corta: `Al ${hoy}, ${no.length} de las ${L.length} playas que sigue Playa Brasil en ${DE} tienen agua impropia en todos sus puntos de control. En la ciudad de Río son ${noRio.length}: ${y(noRio.map(b => b.nombre)) || 'ninguna'}. En Búzios, ${estan('no')(BUZ).length || 'ninguna'}. Cambia con cada boletín, en general una vez por semana.`,
      cuerpo: h('Ciudades con más playas impropias') + tabla(['Ciudad', 'Estado', 'Playas impropias', 'Puntos aptos'], peor.slice(0, 15).map(x => { const q = pts(x.l); return [al(x.l), x.l.uf, `${x.n} de ${x.l.playas.length}`, `${q.si} de ${q.n}`]; }))
        + p('Entrá a cada ciudad para ver el detalle por playa y qué alternativa tenés cerca. <a href="/playas/">Todas las ciudades</a>.')
        + h('¿Está peor que otros años?') + p('Sí, en Río. Según el relevamiento anual de la Folha de S.Paulo con datos del INEA, el estado pasó de 63 puntos “pésimos” a 96: son los que dieron impropio en más de la mitad de las mediciones entre noviembre de 2025 y octubre de 2026. En Ipanema, Leblon y Flamengo empeoraron todos los puntos.')
        + h('Qué no cubre esta lista') + p(TODO ? 'Rio Grande do Norte (Natal, Pipa), Piauí, Pará y Amapá, que no pudimos sumar, y las playas que nadie controla. Que una playa no figure acá no significa que esté limpia.' : 'Bahía, el nordeste, Paraná y el resto del estado de Río (Cabo Frio, Arraial, Angra, Paraty, Niterói) tienen controles propios que todavía no seguimos. Que una playa no figure acá no significa que esté limpia.'),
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
      desc: '“Imprópria para banho” quiere decir que el agua superó el límite de enterococos o de E. coli. Qué se mide y cuál es el límite en Río, San Pablo y Santa Catarina.',
      corta: '“Imprópria para banho” significa que el agua tiene más enterococos o E. coli que lo permitido para bañarse, según la norma nacional CONAMA 274 de 2000. No es un cierre de la playa: podés estar en la arena, pero el organismo ambiental recomienda no entrar al mar. “Própria” quiere decir apta.',
      cuerpo: h('Cuál es el límite') + tabla(['Estado', 'Qué mide', 'Impropia si…'], [['Río de Janeiro (INEA)', 'Enterococos', '<td class="tx">2 o más de las últimas 5 muestras pasan de 100 cada 100 ml, o la última pasa de 400</td>'], ['San Pablo (CETESB)', 'Enterococos', '<td class="tx">2 o más de las últimas 5 muestras pasan de 100 cada 100 ml, o la última pasa de 400</td>'], ['Santa Catarina (IMA)', 'Escherichia coli', '<td class="tx">más del 20% de las muestras de las últimas 5 semanas pasa de 800 cada 100 ml, o la última pasa de 2.000</td>']])
        + h('¿Puede estar impropia aunque la última muestra haya dado bien?') + p('Sí. La clasificación mira las últimas cinco semanas. Si dos muestras recientes dieron mal, la playa sigue impropia aunque la de esta semana esté limpia.')
        + h('¿Y si solo un sector está impropio?') + p('En las playas largas hay varios puntos de control y cada uno se clasifica por separado. Impropio en un punto no condena a toda la playa, pero sí al tramo cercano. En Playa Brasil esas figuran “Con cuidado”.')
        + h('¿Qué significan las banderas?') + p('En San Pablo, CETESB marca con bandera verde las playas aptas y con roja las impropias. No la confundas con la bandera roja de los guardavidas, que avisa de mar peligroso.'),
      fuentes: ['inea', 'cetesb', 'ima', 'conama'], rel: ['que-pasa-si-me-meto-en-una-playa-impropia', 'que-mide-cada-estado-para-decir-si-una-playa-esta-apta', 'que-playas-de-brasil-estan-contaminadas']},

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

    {id: 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia', datos: true, q: '¿Cuánto hay que esperar para meterse al mar después de la lluvia?', titulo: '¿Cuánto esperar para nadar en el mar después de llover?',
      desc: `Al menos 24 horas, aunque figure apta. Con lluvia intensa, el ${num(pct(lluvia[3]), 0)}% de las muestras pasa el límite; sin lluvia, el ${num(pct(lluvia[0]), 0)}%.`,
      corta: 'Al menos 24 horas después de una lluvia intensa, aunque la playa figure apta. Es la recomendación de CETESB, el organismo ambiental de San Pablo. En Santa Catarina, el IMA habla de 24 a 48 horas. La lluvia arrastra cloaca y basura de la calle al mar, y el boletín semanal puede no reflejarlo todavía.',
      cuerpo: h('Por qué la lluvia ensucia el mar') + p('El agua de lluvia baja por desagües, arroyos y canales con todo lo que encuentra: residuos, excremento de animales y cloaca de conexiones irregulares. Las bacterias en el mar suben de golpe cerca de esas salidas.')
        + h('Cuánto empeora, con datos') + p(`Cruzamos ${mil(lluvia.flat().length)} muestras del IMA en Santa Catarina desde ${desde} con la lluvia anotada al tomarlas. Con lluvia intensa, el agua pasa el límite ${num(pct(lluvia[3]) / pct(lluvia[0]))} veces más que sin lluvia:`)
        + tabla(['Lluvia', 'Muestras sobre el límite', 'Valor del medio (E. coli)', 'Muestras'], ['Sin lluvia', 'Débil', 'Moderada', 'Intensa'].map((n, i) => [n, `${num(pct(lluvia[i]))}%`, mil(med(lluvia[i])), mil(lluvia[i].length)]))
        + h('¿Y si llovió poco?') + p('Las recomendaciones hablan de lluvias intensas. Playa Brasil es más prudente: desde 5 mm en el día o el anterior, la playa pasa a “Con cuidado”.')
        + h('Zonas que conviene evitar siempre') + ul(['La salida de canales, arroyos y ríos, y los tramos pegados.', 'Los caños de desagüe pluvial sobre la arena.', 'El agua turbia o con olor, aunque el boletín diga que está apta.'])
        + p('¿Va a llover? En <a href="/playas/">la página de cada playa y ciudad</a> está el pronóstico, y el <a href="/">mapa</a> muestra los próximos 8 días.'),
      fuentes: ['cetesb', 'ineaBol', 'nacion', 'cdc', 'imaVal'], rel: ['que-pasa-si-me-meto-en-una-playa-impropia', 'que-mide-cada-estado-para-decir-si-una-playa-esta-apta', 'que-playas-de-brasil-estan-contaminadas']},

    {id: 'rio-o-buzios-donde-esta-mas-limpia-el-agua', datos: true, q: '¿Río o Búzios: dónde está más limpia el agua?', titulo: '¿Río o Búzios? Dónde está más limpia el agua del mar',
      desc: `Último control: ${pc(pB.pc)} de los puntos aptos en Búzios y ${pc(pR.pc)} en la ciudad de Río. Comparación playa por playa.`,
      corta: `${pB.pc > pR.pc ? 'En Búzios' : pB.pc < pR.pc ? 'En Río' : 'Están parejas'}${pB.pc === pR.pc ? '' : ', por el último control'}. En Búzios dieron aptos ${pB.si} de ${pB.n} puntos (muestra del ${muestra(BUZ)}) y en la ciudad de Río, ${pR.si} de ${pR.n} (muestra del ${muestra(RIO)}). Los dos datos son del INEA. En Río también hay playas con buen historial, como ${y(['leme', 'vermelha', 'prainha', 'reserva'].map(id).filter(b => de(b).v === 'si').map(b => b.nombre).slice(0, 3)) || 'las de la zona oeste'}.`,
      cuerpo: h('Comparación') + tabla(['', 'Río de Janeiro', 'Búzios'], [['Playas para ir hoy', `${estan('si')(RIO).length} de ${RIO.playas.length}`, `${estan('si')(BUZ).length} de ${BUZ.playas.length}`], ['Playas impropias', estan('no')(RIO).length, estan('no')(BUZ).length], ['Puntos aptos', pc(pR.pc), pc(pB.pc)], ['Frecuencia de control', 'semanal', 'más espaciada'], ['Detalle', al(RIO), al(BUZ)]])
        + h('Lo que hay que saber de Búzios') + p('Sus playas se controlan con menos frecuencia, así que el dato puede tener más días. Mirá siempre la fecha de la muestra. Y no todas son iguales: Armação, en el centro, dio impropia en todos los controles del verano 2025/26.')
        + h('Lo que hay que saber de Río') + p('El problema se concentra en la bahía de Guanabara (Botafogo, Flamengo, Urca, Glória) y en las salidas de canales de Ipanema, Leblon y São Conrado. Hacia el oeste, Reserva, Recreio y Prainha suelen dar mejor.')
        + h('Mar y olas') + p('Búzios es una península: casi siempre hay una playa reparada del viento. En Río, casi todo es mar abierto.'),
      fuentes: ['datos', 'folha'], rel: ['playas-tranquilas-para-ir-con-chicos-en-rio-y-buzios', 'se-puede-nadar-en-copacabana-ipanema-y-leblon', 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia']},

...(neS.length > 3 && FAMOSAS.length > 5 ? [{id: 'que-playas-del-nordeste-de-brasil-estan-aptas', datos: true, q: '¿Qué playas del nordeste de Brasil están aptas para nadar?', titulo: 'Playas del nordeste de Brasil aptas para nadar hoy',
      desc: `${neNo.length} de ${NE.length} playas del nordeste tienen agua impropia al ${hoy}. Porto de Galinhas, Maragogi, Jericoacoara, Salvador y más.`,
      corta: `La mayoría. Al ${hoy}, ${neNo.length} de las ${NE.length} playas del nordeste que seguimos tienen agua impropia en todos sus puntos. Entre las más buscadas, ${(v => v.length ? `dieron aptas en todos sus puntos, en las últimas tres semanas, ${y(v.slice(0, 7).map(x => x.n.split(',')[0]))}` : 'ninguna dio apta en todos sus puntos')(FAMOSAS.filter(x => de(x.b).aptos === de(x.b).medidos && (Date.parse(fecha) - Date.parse(x.b.fecha)) / 864e5 <= 21))}. El estado que peor viene es ${ESTADO[neS.at(-1).k].n}, con ${neS.at(-1).n - neS.at(-1).si} de ${neS.at(-1).n} puntos impropios.`,
      cuerpo: h('Las más buscadas') + tabla(['Playa', 'Hoy', 'Puntos aptos', 'Último control', 'Agua'], FAMOSAS.map(x => [`<a href="${ruta(x.b)}">${esc(x.n)}</a>`, ver(x.b), `${de(x.b).aptos} de ${de(x.b).medidos}`, larga(x.b.fecha), `${num(de(x.b).agua, 0)} °C`]))
        + h('Estado por estado') + tabla(['Estado', 'Puntos aptos', 'Playas', 'Qué mide', 'Último control'], neS.map(x => [ESTADO[x.k].n, `${x.si} de ${x.n} (${pc(x.si / x.n * 100)})`, x.v.length, ESTADO[x.k].bac, larga(x.f)]))
        + h('Ciudades con más playas impropias') + tabla(['Ciudad', 'Playas impropias', 'Puntos aptos'], peor.filter(x => GRUPO.NE.includes(x.l.norma)).slice(0, 10).map(x => { const q = pts(x.l); return [`${al(x.l)}, ${x.l.uf}`, `${x.n} de ${x.l.playas.length}`, `${q.si} de ${q.n}`]; }))
        + h('¿Y Natal, Pipa o Fernando de Noronha?') + p('No las tenemos. Rio Grande do Norte publica su boletín semanal, el del IDEMA, en un formato que todavía no leemos. Buscalo antes de viajar.')
        + h('Qué mirar además') + p('La marea cambia mucho la playa en el nordeste: las piletas naturales de Porto de Galinhas o Maragogi se visitan con marea baja. En la página de cada playa están los horarios estimados.'),
      fuentes: ['praialimpa', 'inema', 'semace', 'datos'], rel: ['que-mide-cada-estado-para-decir-si-una-playa-esta-apta', 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', 'cuanto-esperar-para-meterse-al-mar-despues-de-la-lluvia']}] : []),

    {id: 'que-ciudades-de-brasil-tienen-el-agua-mas-limpia', datos: true, q: '¿Qué ciudades de Brasil tienen las playas más limpias?', titulo: 'Playas más limpias de Brasil: ranking por ciudad',
      desc: `Ranking de ${rk.length} ciudades de ${TODO ? DE : 'Río, San Pablo y Santa Catarina'} por porcentaje de puntos aptos en el último control oficial.`,
      corta: `De las ${rk.length} ciudades de ${TODO ? DE : 'Río, San Pablo y Santa Catarina'} con al menos 4 puntos de control vigentes, ${cien.length ? `${cien.length === 1 ? 'una tiene' : `${cien.length} tienen`} todos los puntos aptos al ${hoy}: ${varios(cien.map(x => x.l.nombre))}` : `la mejor al ${hoy} es ${rk[0].l.nombre}, con ${pc(rk[0].pc)} de puntos aptos`}. Las peores son ${y(rk.slice(-3).reverse().map(x => `${x.l.nombre} (${pc(x.pc)})`))}. Mide bacterias en el agua (enterococos, E. coli o coliformes), no transparencia ni basura.`,
      cuerpo: h('Ranking completo') + tabla(['Ciudad', 'Aptos', 'Puntos', 'Estado'], rk.map(x => [al(x.l), pc(x.pc), `${x.si} de ${x.n}`, x.l.uf]))
        + h('Cómo leerlo') + p('Es una foto del último boletín de cada organismo: el del estado o, en Espírito Santo, el del municipio. Cada uno mide su bacteria, así que comparar ciudades de estados distintos es solo orientativo. Una semana de lluvia puede cambiar mucho el orden. Quedan afuera las ciudades con menos de 4 puntos, porque una sola muestra les mueve todo el porcentaje.')
        + (TODO ? '' : p('Bahía, el nordeste, Paraná y el resto del estado de Río no están en la comparación.')),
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
