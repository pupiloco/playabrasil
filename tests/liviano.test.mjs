// El mapa abre con un archivo liviano: tiene que decidir exactamente lo mismo que los datos completos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {motivo} from '../scripts/portugues.mjs';
import {compactar, esAR, expandir, fechas, sumar, evaluar, lugarId, ruta} from '../sitio/criterio.js';

const {playas, clima} = JSON.parse(fs.readFileSync(new URL('datos.json', import.meta.url))), AR = JSON.parse(fs.readFileSync(new URL('argentina.json', import.meta.url)));
playas.push(...AR); for (const b of AR) { clima.zonas[b.clima] ??= Object.values(clima.zonas)[0]; if (b.mar) clima.mar[b.mar] ??= Object.values(clima.mar)[0]; }
const copia = x => JSON.parse(JSON.stringify(x)), {mapa, detalle} = copia(compactar(playas, clima)), L = expandir(mapa.playas), HOY = clima.dias[0];

test('mismo veredicto, motivos y puntaje, todas las playas y todos los días', () => {
  assert.ok(L.length > 3 && L.length === playas.length);
  for (const [k, b] of playas.entries()) for (const d of clima.dias.keys()) for (const c of ['v', 'motivos', 'puntaje', 'ola', 'viento', 'aptos', 'medidos', 'agua']) assert.deepEqual(evaluar(L[k], mapa.clima, d, HOY)[c], evaluar(b, clima, d, HOY)[c], `${b.id} ${c} día ${d}`);
});
test('con el detalle queda completo', () => {
  sumar(L, mapa.clima, detalle);
  for (const [k, b] of playas.entries()) {
    assert.deepEqual(L[k].puntos.map(p => [p.id, p.nombre, p.ok]), b.puntos.map(p => [p.id, p.nombre, p.ok]));
    for (const c of ['nombre', 'uf', 'norma', 'region', 'municipio', 'zona', 'clima', 'mar', 'exposicion', 'nordeste', 'verano', 'texto', 'nota', 'fecha', 'fuente', 'url', 'origen', 'porque', 'bien', 'alertas', 'prohibido']) assert.deepEqual(L[k][c], b[c], `${b.id} ${c}`);
    assert.equal(lugarId(L[k]), lugarId(b)); assert.equal(ruta(L[k]), ruta(b));
    assert.deepEqual(evaluar(L[k], mapa.clima, 0, HOY), evaluar(b, clima, 0, HOY));
  }
});
test('el servicio sin conexión no tiene errores de sintaxis', () => { new Function(fs.readFileSync(new URL('../scripts/sw.js', import.meta.url), 'utf8')); });
test('todo motivo de Brasil tiene su traducción al portugués', () => {
  for (const b of playas.filter(b => !esAR(b))) for (const p of [null, 0, 1]) for (const d of clima.dias.keys()) for (const v of [b.verano, 40]) for (const m of evaluar({...b, verano: v, historial: [['', 1], ['', 0], ['', 0]], puntos: b.puntos.map((x, i) => ({...x, ok: i ? x.ok : p}))}, clima, d, '2027-03-01').motivos) assert.ok(motivo(m), m);
});
test('fechas de cada dato: cuándo se buscó y de cuándo es', () => {
  const C = '2026-12-29T14:16:22-03:00', A = '2026-12-28T17:01:59-03:00', T = {ok: true, ultimo_ok: '2026-12-29', leido: {todo: C}}, F = {boletines: T, sp: T, sc: T, clima: T, resto: {ok: true, ultimo_ok: '2026-12-29', leido: {BA: C, CE: A}}, argentina: {ok: true, ultimo_ok: '2026-12-29', leido: {caru: A, mdp: C}}};
  const f = (b, fu = F) => fechas(typeof b === 'string' ? L.find(x => x.id === b) : b, fu, C, '2026-12-29').map(x => x.join(': ')).join(' | '), x = L.find(b => b.norma === 'RJ' && b.puntos.some(p => p.ok != null));
  assert.match(f(x), /^Agua actualizada: 29\/12\/2026 a las 14:16 \| Muestra más nueva: \d+\/\d+\/\d{4}(, hace \d+ días?|, de hoy)? \| Mar y clima actualizados: 29\/12\/2026 a las 14:16$/);
  assert.match(f('er-federacion-playa-grande'), /^Agua actualizada: 28\/12\/2026 a las 17:01 \(después no se pudo volver a leer\) \| Muestra más nueva: 21\/12\/2026, hace 8 días \|/);
  assert.match(f('bue-mar-del-plata-varese'), /14:16 \| Dato más nuevo: diciembre de 2026 \|/); assert.match(f('bue-pinamar-carilo'), /^Agua: sin un análisis/); assert.match(f('sfe-santa-fe-costanera-este'), /prohibido/);
  assert.match(f({...x, norma: 'CE'}), /28\/12\/2026 a las 17:01 \(después/); assert.doesNotMatch(f({...x, norma: 'BA'}), /después/);
  assert.match(f(x, {...F, boletines: {ok: false, ultimo_ok: '2026-12-27'}}), /^Agua actualizada: 27\/12\/2026 \(después/); // datos guardados de antes, sin la hora
  for (const b of L) assert.doesNotMatch(f(b), /undefined|null|NaN/);
});
