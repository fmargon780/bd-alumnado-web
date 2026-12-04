/* La carpeta propia de la app («BD ALUMNADO», en la cuenta de administración del centro). Aquí solo se deja preparada: comprobar que se puede escribir y guardar `_app.json`
   (quién la preparó y cuándo). Lo que se guarda de verdad llega en la fila 24, un fichero por cambio. `fs` = { escribirTexto, existeFichero } de datos/carpetas.js. */
export const FICHERO_APP = '_app.json';

/* Devuelve { estado: 'ok' | 'sin-permiso', creada }. Si ya había `_app.json` no lo toca. */
export async function prepararCarpetaApp(fs, dir, quien, version, ahora) {
  try {
    if (await fs.existeFichero(dir, FICHERO_APP)) return { estado: 'ok', creada: false };
    await fs.escribirTexto(dir, FICHERO_APP, JSON.stringify({ app: 'bd-alumnado', version: version, preparadaPor: quien || '', cuando: ahora || new Date().toISOString() }, null, 2) + '\n');
    return { estado: 'ok', creada: true };
  } catch (e) {
    return { estado: 'sin-permiso', creada: false };
  }
}
