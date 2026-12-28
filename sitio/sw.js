// Generado: editar scripts/sw.js
// Estilos, scripts y letras salen de lo guardado. Páginas y datos se piden siempre a la red, y lo guardado
// se usa solo si no hay conexión o si tarda demasiado: el estado del agua cambia todos los días.
const FIJO = 'fijo-e8040237', VIVO = 'vivo-1', ARCHIVOS = ["/app.js?v=825c8227","/criterio.js?v=825c8227","/historial.js?v=825c8227","/origen.js?v=825c8227","/pwa.js?v=825c8227","/pagina.css?v=825c8227","/vendor/leaflet-1.9.4.js","/letras/barlow-400.woff2","/letras/barlow-600.woff2","/letras/barlow-700.woff2","/letras/barlow-condensed-700.woff2","/favicon.svg"], INICIO = ['/', '/datos/mapa.json', '/datos/detalle.json', '/sin-conexion/'], TOPE = 120, ESPERA = 4000;

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(FIJO)).addAll(ARCHIVOS);
  const v = await caches.open(VIVO); await Promise.all(INICIO.map(u => v.add(new Request(u, {cache: 'no-cache'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== FIJO && k !== VIVO) await caches.delete(k);
  await self.registration.navigationPreload?.enable();
  await self.clients.claim();
})()));

async function guardar(clave, r) {
  const c = await caches.open(VIVO); await c.delete(clave); await c.put(clave, r); // al final de la fila
  const ks = (await c.keys()).filter(k => !INICIO.includes(new URL(k.url).pathname));
  for (const k of ks.slice(0, Math.max(0, ks.length - TOPE))) await c.delete(k);
}
async function vivo(e, clave) {
  const guardado = await (await caches.open(VIVO)).match(clave);
  let copia; const red = (async () => { const r = await e.preloadResponse || await fetch(e.request); if (r.ok && !r.redirected) copia = r.clone(); return r; })();
  e.waitUntil(red.then(() => copia && guardar(clave, copia)).catch(() => {}));
  if (guardado) return Promise.race([red.then(r => r.status >= 500 ? guardado : r, () => guardado), new Promise(f => setTimeout(f, ESPERA, guardado))]);
  try { return await red; } catch (x) { if (e.request.mode === 'navigate') { const s = await caches.match('/sin-conexion/'); if (s) return s; } throw x; }
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin) return;
  if (ARCHIVOS.includes(u.pathname + u.search)) return e.respondWith(caches.match(q, {cacheName: FIJO}).then(r => r ?? fetch(q)));
  // Una página guardada antes de un cambio pide la versión anterior del estilo: sin red, sirve la nueva
  if (ARCHIVOS.some(a => a.split('?')[0] === u.pathname)) return e.respondWith(fetch(q).catch(() => caches.match(q, {cacheName: FIJO, ignoreSearch: true})));
  if (u.pathname.startsWith('/api/') || u.pathname === '/mcp') return;
  if (q.mode === 'navigate' || u.pathname.startsWith('/datos/')) e.respondWith(vivo(e, u.pathname));
});
