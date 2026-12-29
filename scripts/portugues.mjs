// Textos en portugués para /pt/: solo Brasil. Los motivos salen de evaluar() en español y se traducen acá;
// tests/liviano.test.mjs controla que no quede ninguno sin traducir.
export const VER = {si: 'Pode ir', ojo: 'Com cuidado', no: 'Não entre na água', nd: 'Sem dado'};
export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** Por sigla: [nombre, «em» + nombre, órgano]. RJ incluye la capital, Búzios y el resto del estado. */
export const UF = {
  MA: ['Maranhão', 'no Maranhão'], CE: ['Ceará', 'no Ceará'], PB: ['Paraíba', 'na Paraíba'], PE: ['Pernambuco', 'em Pernambuco'], AL: ['Alagoas', 'em Alagoas'], SE: ['Sergipe', 'em Sergipe'], BA: ['Bahia', 'na Bahia'],
  ES: ['Espírito Santo', 'no Espírito Santo'], RJ: ['Rio de Janeiro', 'no estado do Rio'], SP: ['São Paulo', 'no litoral de SP'], PR: ['Paraná', 'no Paraná'], SC: ['Santa Catarina', 'em Santa Catarina'], RS: ['Rio Grande do Sul', 'no Rio Grande do Sul']};
const ART = {'rio-de-janeiro': 'no', guaruja: 'no', 'recife-pe': 'no', 'cabo-de-santo-agostinho-pe': 'no', 'conde-pb': 'no', 'conde-ba': 'no', 'prado-ba': 'no'};
export const nombre = l => l.id === 'rio-de-janeiro' ? 'Rio de Janeiro' : l.nombre;
export const em = l => `${ART[l.id] ?? 'em'} ${nombre(l)}`;
export const fuente = f => f.replace(', vía ', ', via ').replace('cada municipio', 'cada município').replace(' de Alagoas', ' de Alagoas');
export const bacteria = b => b.replace('coliformes o enterococos', 'coliformes ou enterococos');

const FIJOS = {
  'agua apta y con buen historial': 'água própria e com bom histórico', 'agua apta en el último control': 'água própria no último boletim', 'agua apta, pero con mucho viento': 'água própria, mas com muito vento',
  'en los últimos boletines cambió seguido': 'mudou com frequência nos últimos boletins', 'el verano pasado dio casi siempre impropia': 'no verão passado ficou quase sempre imprópria',
  'lluvia: esperá 24 horas': 'chuva: espere 24 horas', 'mar fuerte para nadar': 'mar agitado para nadar', 'la medición tiene más de 3 semanas': 'a medição tem mais de 3 semanas'};
const REGLAS = [
  [/^agua apta en (\d+) de sus (\d+) puntos$/, (_, a, b) => `água própria em ${a} de ${b} pontos`],
  [/^impropia por (.+) en (?:sus (\d+) puntos|su único punto), según el control del (\S+)$/, (_, b, n, f) => `imprópria por ${bacteria(b)} ${n ? `nos ${n} pontos` : 'no único ponto'}, segundo o boletim de ${f}`],
  [/^no hay una muestra vigente \(la última es del (\S+)\)$/, (_, f) => `não há amostra recente (a última é de ${f})`]];
/** Devuelve null si no sabe traducirlo. */
export function motivo(m) {
  if (FIJOS[m]) return FIJOS[m];
  for (const [r, f] of REGLAS) if (r.test(m)) return m.replace(r, f);
  return null;
}
export const motivos = ms => ms.map(m => { const t = motivo(m); if (!t) console.warn(`::warning::Falta traducir al portugués: ${m}`); return t; }).filter(Boolean);
