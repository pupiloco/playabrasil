// El mapa abre con un archivo liviano: tiene que decidir exactamente lo mismo que los datos completos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {motivo} from '../scripts/portugues.mjs';
import {compactar, esAR, expandir, sumar, evaluar, lugarId, ruta} from '../sitio/criterio.js';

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
