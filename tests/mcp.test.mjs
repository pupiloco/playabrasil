import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as F from '../functions/mcp.js';
import {hoyBrasil} from '../sitio/criterio.js';
import {porque} from '../sitio/historial.js';

// Muestra fija de los datos publicados, con el pronóstico corrido para que empiece hoy
const D = JSON.parse(fs.readFileSync(new URL('./datos.json', import.meta.url), 'utf8')), hoy = hoyBrasil();
D.playas.push(...JSON.parse(fs.readFileSync(new URL('./argentina.json', import.meta.url), 'utf8')));
D.clima.dias = D.clima.dias.map((_, i) => new Date(Date.parse(hoy + 'T12:00Z') + i * 864e5).toISOString().slice(0, 10));
const H = fs.readFileSync(new URL('./historial.json', import.meta.url), 'utf8'), env = {ASSETS: {fetch: async u => String(u).includes('/historial/') ? new Response(String(u).endsWith('/ubatuba.json') ? H : '{"playas":{}}') : new Response(JSON.stringify(D))}}, V = '2026-07-28', K = 'io.modelcontextprotocol/';
const post = async (m, h = {}) => { const r = await F.onRequestPost({env, request: new Request('https://playabrasil.com/mcp', {method: 'POST', headers: {'Content-Type': 'application/json', ...h}, body: typeof m === 'string' ? m : JSON.stringify(m)})}); const t = await r.text(); return {s: r.status, b: t ? JSON.parse(t) : null}; };
const usar = async (name, args) => (await post({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name, arguments: args}})).b.result;
const nuevo = (method, params = {}, h = {}) => post({jsonrpc: '2.0', id: 1, method, params: {...params, _meta: {[K + 'protocolVersion']: V, [K + 'clientCapabilities']: {}}}}, {'MCP-Protocol-Version': V, 'Mcp-Method': method, ...(params.name && {'Mcp-Name': params.name}), ...h});

test('protocolo anterior: initialize, notificación y lista', async () => {
  const i = await post({jsonrpc: '2.0', id: 0, method: 'initialize', params: {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 't', version: '1'}}});
  assert.equal(i.b.result.protocolVersion, '2025-06-18'); assert.ok(i.b.result.instructions); assert.equal(i.b.result.resultType, undefined);
  assert.deepEqual(await post({jsonrpc: '2.0', method: 'notifications/initialized'}), {s: 202, b: null});
  assert.deepEqual((await post({jsonrpc: '2.0', id: 1, method: 'tools/list'})).b.result.tools.map(t => t.name), ['estado_playa', 'mejores_playas', 'historial_playa', 'cobertura']);
});
test('protocolo 2026-07-28: discover, cabeceras y errores', async () => {
  const d = await nuevo('server/discover'); assert.equal(d.b.result.resultType, 'complete'); assert.ok(d.b.result.supportedVersions.includes(V));
  assert.equal((await nuevo('tools/call', {name: 'cobertura', arguments: {}})).b.result.isError, undefined);
  const mal = await nuevo('tools/call', {name: 'cobertura', arguments: {}}, {'Mcp-Name': 'otra'}); assert.deepEqual([mal.s, mal.b.error.code], [400, -32020]);
  assert.equal((await nuevo('tools/list', {}, {'Mcp-Method': 'x'})).b.error.code, -32020);
  const v = await post({jsonrpc: '2.0', id: 1, method: 'tools/list', params: {_meta: {[K + 'protocolVersion']: '2099-01-01'}}}, {'MCP-Protocol-Version': '2099-01-01'}); assert.deepEqual([v.s, v.b.error.code], [400, -32022]);
  const n = await nuevo('resources/list'); assert.deepEqual([n.s, n.b.error.code], [404, -32601]);
});
test('entradas rotas no tiran el servidor', async () => {
  for (const [m, c] of [['{', -32700], [[], -32600], [{jsonrpc: '2.0', id: 1}, -32600]]) assert.equal((await post(m)).b.error.code, c);
  assert.equal((await post({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'toString'}})).b.error.code, -32602);
  for (const a of [{}, {playa: 5}, {playa: 'Copa', fecha: 'ayer'}, {playa: 'Ipanema', fecha: '2020-01-01'}, {playa: 'Marte'}, {playa: 'Enseada', lugar: 'Amazonas'}]) assert.equal((await usar('estado_playa', a)).isError, true, JSON.stringify(a));
});
test('respuestas', async () => {
  const i = await usar('estado_playa', {playa: 'praia de ipanema'}); assert.equal(i.structuredContent.playas.length, 1); assert.equal(i.structuredContent.playas[0].puntos.length, 3); assert.match(i.content[0].text, /Agua actualizada: .*(Muestra más nueva|Último control): \d+\/\d+\/\d{4}/);
  const e = await usar('estado_playa', {playa: 'Enseada'}); assert.ok(e.structuredContent.coincidencias >= 3);
  assert.equal((await usar('estado_playa', {playa: 'Enseada', lugar: 'Ubatuba'})).structuredContent.coincidencias, 1);
  const f = await usar('estado_playa', {playa: 'Florianópolis'}); assert.match(f.content[0].text, /mejores_playas/);
  const m = await usar('mejores_playas', {lugar: 'Búzios', fecha: 'mañana', limite: 3}); assert.equal(m.structuredContent.recomendadas.length, 3); assert.equal(m.structuredContent.fecha, D.clima.dias[1]); assert.ok(m.structuredContent.recomendadas.every(x => x.municipio === 'Armação dos Búzios' && x.puntaje != null));
  const r = await usar('mejores_playas', {lugar: 'Rio de Janeiro', limite: 25}); assert.ok(r.structuredContent.recomendadas.every(x => x.veredicto !== 'no_apta')); assert.equal((await usar('mejores_playas', {lugar: 'Amazonas'})).isError, true);
  const ba = await usar('mejores_playas', {lugar: 'nordeste', limite: 25}); assert.ok(ba.structuredContent.evaluadas > 5); assert.ok(ba.structuredContent.recomendadas.every(x => ['BA', 'PE'].includes(x.estado)));
  assert.match((await usar('historial_playa', {playa: 'Porto da Barra'})).content[0].text, /solo la calificación.*E\. coli/);
  assert.equal((await usar('cobertura', {})).structuredContent.lugares.reduce((n, l) => n + l.playas, 0), D.playas.length);
});
test('Argentina', async () => {
  const t = async (h, a) => (await usar(h, a)).content[0].text;
  const x = await t('estado_playa', {playa: 'Playa Grande', lugar: 'Entre Ríos'}); assert.match(x, /No te metas al agua.*\n.*57 enterococos/); assert.match(x, /Fuente: CARU, https/); assert.doesNotMatch(x, /Mar: olas|undefined|null/);
  assert.match(await t('estado_playa', {playa: 'Costanera Este'}), /no habilitó el baño/); assert.match(await t('estado_playa', {playa: 'Varese', lugar: 'Mar del Plata'}), /Dato de diciembre de 2026/); assert.match(await t('estado_playa', {playa: 'Lago Espejo'}), /Sin dato/);
  const ar = (await usar('mejores_playas', {lugar: 'Argentina'})).structuredContent, br = (await usar('mejores_playas', {lugar: 'Brasil', limite: 25})).structuredContent;
  assert.equal(ar.evaluadas, 7); assert.ok(ar.recomendadas.every(b => b.pais === 'AR')); assert.ok(br.recomendadas.every(b => b.pais === 'BR')); assert.equal(ar.evaluadas + br.evaluadas, D.playas.length);
  const pi = await t('mejores_playas', {lugar: 'Pinamar'}); assert.match(pi, /Ninguna tiene un análisis de agua vigente[\s\S]*Cariló/); assert.doesNotMatch(pi, /undefined|null|impropia en todos/); assert.match(await t('estado_playa', {playa: 'La Balandra'}), /baño prohibido/);
  for (const h of [{playa: 'Cariló'}, {playa: 'Las Palmeras'}, {playa: 'Costanera Este'}, {playa: 'Varese'}]) assert.doesNotMatch(await t('historial_playa', h), /undefined|null/);
});
test('historial de muestras', async () => {
  const h = await usar('historial_playa', {playa: 'Enseada', lugar: 'Ubatuba', muestras: 5}), b = h.structuredContent.playas[0];
  assert.equal(h.structuredContent.coincidencias, 1); assert.deepEqual(b.limites, [100, 400]); assert.equal(b.puntos[0].muestras.length, 5);
  assert.ok(b.puntos[0].muestras.every((m, i, v) => typeof m.valor === 'number' && (!i || m.fecha < v[i - 1].fecha))); assert.match(h.content[0].text, /enterococos cada 100 ml/);
  assert.equal((await usar('historial_playa', {playa: 'Marte'})).isError, true);
});
test('la explicación sigue la regla oficial', () => {
  const s = (v, ok) => v.map((x, i) => [`2026-12-0${i + 1}`, i === v.length - 1 ? ok : null, x]);
  assert.match(porque(s([10, 440, 20, 188, 5], 0), 'SP'), /2 de las últimas 5.*440.*188.*La última dio bien \(5\)/);
  assert.match(porque(s([1, 1, 1, 1, 2200], 0), 'SP'), /más del tope de 400/); assert.match(porque(s([1, 1, 440, 1, 2], 1), 'SP'), /^Apto: solo 1/);
  assert.match(porque(s(['<10', 20, 30, 40, '>24196'], 0), 'SC'), />24\.196/); assert.equal(porque(s([1, 1, 1, 1, 1], 0), 'SP'), ''); assert.equal(porque([['2026-12-01', 1]], 'RJ'), '');
});
test('GET explica o rechaza', () => {
  const g = a => F.onRequest({request: new Request('https://playabrasil.com/mcp', {headers: {Accept: a}})});
  assert.equal(g('text/html').status, 302); assert.equal(g('text/event-stream').status, 405);
});
