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
test('fechas de cada dato', () => {
  const F = Object.fromEntries(['boletines', 'sp', 'sc', 'resto', 'argentina', 'clima'].map(k => [k, {ok: true, ultimo_ok: '2026-12-29'}])), C = '2026-12-29T14:16:22-03:00', f = (id, fu = F) => fechas(L.find(b => b.id === id), fu, C, '2026-12-29').map(x => x[1]);
  const x = L.find(b => b.norma === 'RJ' && b.puntos.some(p => p.ok != null)), [a, m] = f(x.id);
  assert.match(a, /^muestra del \d+\/\d+\/\d{4}(, hace \d+ días?|, de hoy)?$/); assert.equal(m, 'actualizado el 29/12/2026 a las 14:16');
  assert.equal(f('bue-mar-del-plata-varese')[0], 'dato de diciembre de 2026'); assert.match(f('bue-pinamar-carilo')[0], /^sin un análisis/); assert.match(f('sfe-santa-fe-costanera-este')[0], /prohibido/); assert.match(f('er-federacion-playa-grande')[0], /^muestra del 21\/12\/2026, hace 8 días$/);
  const mal = f(x.id, {...F, boletines: {ok: false, ultimo_ok: '2026-12-27'}, clima: {ok: false, ultimo_ok: '2026-12-28'}}); assert.match(mal[0], /No se pudo volver a leer desde el 27\/12\/2026/); assert.equal(mal[1], 'actualizado el 28/12/2026');
  for (const b of L) assert.doesNotMatch(JSON.stringify(fechas(b, F, C, '2026-12-29')), /undefined|null|NaN/);
});
