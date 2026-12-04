/* soporte-cargar.js — presenta la app al botón «Soporte» único y lo pide (fila 42, docs/42-BOTON-DE-SOPORTE.md).
   El botón y su ventana no son de este repositorio: viven en `fmargon780/soporte-apps` y se piden a Google después de cargar la página.
   Aquí solo se hacen tres cosas: recoger los errores tempranos (hasta que existe el botón, que desde ahí los recoge él), poner
   `window.SOPORTE_APP` (repo, versión y lo que el botón pregunta: pantalla, contexto, persona y errores) y pedir el botón con un <script>
   metido por código tras el `load`. Si falla, no se ve nada ni se escribe nada en la consola. Se repite al volver la conexión y cada diez minutos.
   No se pide bajo un navegador manejado por un programa (navigator.webdriver) salvo que la dirección lleve `soporte=1`. */
const REPO = 'fmargon780/bd-alumnado';
const DIRECCION = 'https://script.google.com/macros/s/AKfycbz2LFRhlvnlUjr_QZFW5cuY3ayE-wmXCCg1TdtUCNDJ6SEosNMetkZP6muz1NVwFDMXhQ/exec?boton=1&repo=' + REPO;
const CADA_MS = 10 * 60 * 1000, MAX_ERRORES = 20, LARGO_ERROR = 300;
const PANTALLAS = { '#/ajustes': 'Carpetas', '#/que-tomo': 'Qué tomo del Centro de datos', '#/comparar': 'Comparar con la app de hoy', '#/listados': 'Listados', '#/documentos': 'Documentos', '#/estadisticas': 'Estadísticas' };

/* Solo el nombre de la pantalla: nunca el identificador de un alumno. */
export function nombreDePantalla(hash) {
  const h = String(hash || '');
  if (h === '' || h === '#' || h === '#/') return 'Buscador';
  if (/^#\/alumno(\/|$)/.test(h)) return 'Ficha de un alumno';
  return PANTALLAS[h.split('?')[0]] || 'Pantalla de la app';
}

export function sePide(busqueda, webdriver) {
  if (/(^|[?&])soporte=1(&|$)/.test(busqueda || '')) return true;
  return !webdriver;
}

const errores = [];
function apuntarError(ventana, texto) {
  if (ventana.__soporteBoton) return;   /* desde que existe el botón, los recoge él: saldrían repetidos */
  const d = new Date(), dos = (n) => (n < 10 ? '0' : '') + n;
  errores.push(dos(d.getHours()) + ':' + dos(d.getMinutes()) + ' ' + String(texto).replace(/\s+/g, ' ').slice(0, LARGO_ERROR));
  if (errores.length > MAX_ERRORES) errores.shift();
}

export function iniciar(ventana, version) {
  const doc = ventana.document;
  ventana.addEventListener('error', (e) => apuntarError(ventana, (e && e.message) + (e && e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')' : '')));
  ventana.addEventListener('unhandledrejection', (e) => { const r = e && e.reason; apuntarError(ventana, 'Promesa rechazada: ' + ((r && r.message) || r)); });
  const consola = ventana.console;
  if (consola && typeof consola.error === 'function') {
    const original = consola.error;
    consola.error = function () {
      try { apuntarError(ventana, Array.prototype.map.call(arguments, (a) => (a && a.message) ? a.message : String(a)).join(' ')); } catch (e) { /* recoger errores nunca puede dar errores */ }
      return original.apply(consola, arguments);
    };
  }
  ventana.SOPORTE_APP = {
    repo: REPO,
    version: String(version),
    pantalla: () => nombreDePantalla(ventana.location.hash),
    contexto: () => 'web',
    persona: () => { const el = doc.getElementById('quien'); return { nombre: el ? String(el.textContent || '').trim() : '', correo: '' }; },
    errores: () => errores.slice()
  };
  if (!sePide(ventana.location.search, ventana.navigator && ventana.navigator.webdriver)) return;
  let pidiendo = false;
  const pedir = () => {
    if (ventana.__soporteBoton || pidiendo || !doc.body) return;
    pidiendo = true;
    const s = doc.createElement('script');
    s.crossOrigin = 'anonymous';   /* sin las cuentas de Google de este Chrome: con varias, Google lo manda a /u/N/ y no carga (fila 44) */
    s.src = DIRECCION; s.async = true;
    s.onload = s.onerror = () => { pidiendo = false; s.remove(); };
    doc.head.appendChild(s);
  };
  const empezar = () => { pedir(); ventana.addEventListener('online', pedir); ventana.setInterval(pedir, CADA_MS); };
  if (doc.readyState === 'complete') empezar(); else ventana.addEventListener('load', empezar);
}
