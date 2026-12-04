/* Guardar los informes en la carpeta propia de la app: un PDF por unidad en `Documentos/<curso>/` (siempre el mismo fichero: al rehacerlo se sustituye) y lo guardado del curso en `_estado.json` junto a ellos.
   Cada fichero se comprueba leyéndolo de vuelta. `fs` = { escribirBytes, escribirTexto, leerBytes, leerTexto } de datos/carpetas.js. Devuelven { ok: true } o { ok: false, error }: si no es ok, NO está guardado. */
const carpeta = (curso) => 'Documentos/' + curso;

export async function guardarPdf(fs, dir, curso, nombre, bytes) {
  const ruta = carpeta(curso) + '/' + nombre;
  try {
    await fs.escribirBytes(dir, ruta, bytes);
    const v = await fs.leerBytes(dir, ruta);
    if (v.length !== bytes.length || v.some((b, i) => b !== bytes[i])) return { ok: false, error: 'No se ha podido comprobar el PDF guardado.' };
  } catch (e) { return { ok: false, error: 'No se ha podido escribir en la carpeta de la app.' }; }
  return { ok: true };
}

export async function guardarEstado(fs, dir, curso, estado) {
  const ruta = carpeta(curso) + '/_estado.json', texto = JSON.stringify(estado, null, 2) + '\n';
  try { await fs.escribirTexto(dir, ruta, texto); if ((await fs.leerTexto(dir, ruta)) !== texto) return { ok: false, error: 'No se ha podido comprobar lo guardado.' }; } catch (e) { return { ok: false, error: 'No se ha podido escribir en la carpeta de la app.' }; }
  return { ok: true };
}
