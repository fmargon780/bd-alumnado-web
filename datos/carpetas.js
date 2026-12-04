/* Las carpetas del ordenador: elegirlas, recordarlas y abrirlas. Solo Chrome y Edge (File System Access). Una carpeta es el «handle» que da el navegador.
   Para las pruebas, `globalThis.__pruebasBD` puede traer un `showDirectoryPicker` y un `almacen` de mentira. */
const NOMBRE_BD = 'bd-alumnado', ALMACEN = 'carpetas';
const pruebas = function () { return globalThis.__pruebasBD || {}; };

function abrirBd() {
  return new Promise(function (ok, mal) {
    const p = indexedDB.open(NOMBRE_BD, 1);
    p.onupgradeneeded = function () { if (!p.result.objectStoreNames.contains(ALMACEN)) p.result.createObjectStore(ALMACEN); };
    p.onsuccess = function () { ok(p.result); };
    p.onerror = function () { mal(p.error); };
  });
}

const almacenBd = {
  async leer(clave) {
    const bd = await abrirBd();
    return new Promise(function (ok) { const q = bd.transaction(ALMACEN, 'readonly').objectStore(ALMACEN).get(clave); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; });
  },
  async guardar(clave, valor) {
    const bd = await abrirBd();
    return new Promise(function (ok, mal) { const t = bd.transaction(ALMACEN, 'readwrite'); t.objectStore(ALMACEN).put(valor, clave); t.oncomplete = function () { ok(); }; t.onerror = function () { mal(t.error); }; });
  }
};
const almacen = function () { return pruebas().almacen || almacenBd; };

export function haySoporte() { return !!(pruebas().showDirectoryPicker || globalThis.showDirectoryPicker); }

/* Pide al usuario una carpeta. Hay que llamarla desde un clic. La del Centro de datos se pide solo de lectura. Devuelve null si cancela. */
export async function elegirCarpeta(escribir) {
  const f = pruebas().showDirectoryPicker || globalThis.showDirectoryPicker.bind(globalThis);
  try { return await f({ mode: escribir ? 'readwrite' : 'read' }); } catch (e) { if (e && e.name === 'AbortError') return null; throw e; }
}

/* Recuerda la carpeta bajo `clave` ('centro' o 'app'). Si el navegador no puede guardarla, sigue sin recordarla. */
export async function recordarCarpeta(clave, handle) {
  try { await almacen().guardar(clave, handle); return true; } catch (e) { return false; }
}
export async function carpetaRecordada(clave) {
  try { return await almacen().leer(clave); } catch (e) { return null; }
}

/* ¿Se puede usar la carpeta? 'granted' | 'prompt' | 'denied'. Con `pedir` (desde un clic) pregunta de nuevo. */
export async function permisoDeCarpeta(handle, escribir, pedir) {
  if (!handle || !handle.queryPermission) return 'granted';
  const op = { mode: escribir ? 'readwrite' : 'read' };
  let p = await handle.queryPermission(op);
  if (p !== 'granted' && pedir) p = await handle.requestPermission(op);
  return p;
}

/* Abre una subcarpeta o un fichero por su ruta («hecho/alumnado/26-27/actuales.json»). */
async function irA(dir, ruta, crear) {
  const trozos = ruta.split('/').filter(Boolean), nombre = trozos.pop();
  let d = dir;
  for (const t of trozos) d = await d.getDirectoryHandle(t, crear ? { create: true } : undefined);
  return { dir: d, nombre: nombre };
}
export async function leerBytes(dir, ruta) {
  const { dir: d, nombre } = await irA(dir, ruta);
  const f = await (await d.getFileHandle(nombre)).getFile();
  return new Uint8Array(await f.arrayBuffer());
}
export async function leerTexto(dir, ruta) { return new TextDecoder('utf-8').decode(await leerBytes(dir, ruta)); }
export async function leerJson(dir, ruta) { return JSON.parse(await leerTexto(dir, ruta)); }

/* Escribe un fichero (siempre entero) en la carpeta. Falla si no hay permiso. */
export async function escribirTexto(dir, ruta, texto) {
  const { dir: d, nombre } = await irA(dir, ruta, true);
  const w = await (await d.getFileHandle(nombre, { create: true })).createWritable();
  await w.write(texto);
  await w.close();
}
/* Los nombres de los ficheros de una subcarpeta («cambios»). Falla con NotFoundError si no existe. */
export async function listarNombres(dir, ruta) {
  let d = dir;
  for (const t of ruta.split('/').filter(Boolean)) d = await d.getDirectoryHandle(t);
  const nombres = [];
  for await (const [nombre, h] of d.entries()) if (h.kind === 'file') nombres.push(nombre);
  return nombres;
}
export async function existeFichero(dir, ruta) {
  try { await leerBytes(dir, ruta); return true; } catch (e) { return false; }
}

/* Un intento que no puede tardar más de `ms`: si la carpeta no contesta, se dice y se ofrece elegirla otra vez. */
export function conTiempo(promesa, ms, mensaje) {
  return new Promise(function (ok, mal) {
    const t = setTimeout(function () { mal(new Error(mensaje || 'La carpeta no contesta.')); }, ms);
    promesa.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); mal(e); });
  });
}

/* Escribe un fichero binario (un PDF) entero en la carpeta. Falla si no hay permiso. */
export async function escribirBytes(dir, ruta, bytes) {
  const { dir: d, nombre } = await irA(dir, ruta, true);
  const w = await (await d.getFileHandle(nombre, { create: true })).createWritable();
  await w.write(bytes);
  await w.close();
}
