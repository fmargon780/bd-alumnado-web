/* Lo que la pantalla «Documentos» lee de la carpeta propia de la app («BD ALUMNADO»): la oferta de materias (OFERTA.json), el membrete (MEMBRETE.png o .jpg), lo guardado del curso y los PDF que hay.
   Solo lee. `fs` = { leerJson, leerBytes, listarNombres } de datos/carpetas.js. Nada de esto viene del Centro de datos. */
export const FICHERO_OFERTA = 'OFERTA.json';
export const FICHERO_REPARTO_BACH = 'REPARTO-JEFATURA-BACH.json';
const MEMBRETES = [['MEMBRETE.png', 'image/png'], ['MEMBRETE.jpg', 'image/jpeg'], ['MEMBRETE.jpeg', 'image/jpeg']];
export const carpetaDelCurso = (curso) => 'Documentos/' + curso;
export const FICHERO_ESTADO = '_estado.json';

/* La oferta: { estado: 'ok', filas } | { estado: 'sin-fichero' | 'error' }. */
export async function leerOferta(fs, dir) {
  let j;
  try { j = await fs.leerJson(dir, FICHERO_OFERTA); } catch (e) { return { estado: e && e.name === 'NotFoundError' ? 'sin-fichero' : 'error' }; }
  return j && Array.isArray(j.filas) ? { estado: 'ok', filas: j.filas } : { estado: 'error' };
}

/* El reparto de Jefatura de Bachillerato (copia del de la app de hoy, hasta que se haga en esta app): { estado: 'ok', cursoEscolar, cursos } | { estado: 'sin-fichero' | 'error' }. Si falta, nada se rompe. */
export async function leerReparto(fs, dir) {
  let j;
  try { j = await fs.leerJson(dir, FICHERO_REPARTO_BACH); } catch (e) { return { estado: e && e.name === 'NotFoundError' ? 'sin-fichero' : 'error' }; }
  return j && j.cursos && typeof j.cursos === 'object' ? { estado: 'ok', cursoEscolar: String(j.cursoEscolar || ''), cursos: j.cursos } : { estado: 'error' };
}

/* El membrete: { bytes, mime } o null si no está (los informes salen sin él). */
export async function leerMembrete(fs, dir) {
  for (const [nombre, mime] of MEMBRETES) { try { const bytes = await fs.leerBytes(dir, nombre); if (bytes && bytes.length) return { bytes, mime, nombre }; } catch (e) { /* se prueba el siguiente */ } }
  return null;
}

/* Lo guardado del curso (o null) y los nombres de los PDF que hay. */
export async function leerDelCurso(fs, dir, curso) {
  let estado = null, nombres = [];
  try { estado = await fs.leerJson(dir, carpetaDelCurso(curso) + '/' + FICHERO_ESTADO); } catch (e) { estado = null; }
  try { nombres = (await fs.listarNombres(dir, carpetaDelCurso(curso))).filter((n) => /\.pdf$/i.test(n)); } catch (e) { nombres = []; }
  return { estado, nombres };
}

/* El PDF de una unidad ya guardado. */
export const leerPdf = (fs, dir, curso, nombre) => fs.leerBytes(dir, carpetaDelCurso(curso) + '/' + nombre);
