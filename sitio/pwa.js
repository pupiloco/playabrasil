// Instala el servicio que guarda el sitio en el teléfono y avisa cuando lo que se ve no es de hoy.
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js', {updateViaCache: 'none'}).catch(() => {}));

const raiz = document.documentElement;
function avisar() {
  const c = raiz.dataset.corrida, horas = c ? (Date.now() - Date.parse(c)) / 36e5 : 0, sin = !navigator.onLine;
  let a = document.getElementById('red');
  if (!sin && horas < 30) { a?.remove(); return; }
  if (!a) { a = document.createElement('p'); a.id = 'red'; a.setAttribute('role', 'status'); document.body.prepend(a); }
  a.textContent = `${sin ? 'Sin conexión. ' : ''}${c ? `Estos datos son del ${+c.slice(8, 10)}/${+c.slice(5, 7)} a las ${c.slice(11, 16)}: pueden haber cambiado.` : ''}`;
}
for (const e of ['online', 'offline', 'datos']) addEventListener(e, avisar);
avisar();
