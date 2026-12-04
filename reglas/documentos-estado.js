/* El estado de cada informe por unidad: «Al día», «Falta» o «Ha cambiado» (con el motivo). Solo hace cuentas: recibe las unidades de reglas/informe.js, lo que se guardó la última vez y los PDF que hay en la
   carpeta, y devuelve el estado. No importa nada ni sabe de pantallas ni de carpetas. Lo guardado no lleva nombres ni números de alumnos: solo la huella de cada unidad.
   Forma de lo guardado (`Documentos/<curso>/_estado.json`): { version: 1, piezas: { 'ESO|1º ESO A': { huellaDatos, huellaIds, n, membrete, cuando } }, revisados: [clave de aviso], tanda: { etapas: ['ESO'] } | null } */
export const ESTADO_VACIO = { version: 1, piezas: {}, revisados: [], tanda: null };

export const claveDePieza = (etapa, unidad) => etapa + '|' + unidad;

/* Lo guardado, normalizado (si no hay nada o está roto, vacío). */
export function estadoGuardado(j) {
  if (!j || typeof j !== 'object' || j.version !== 1) return { version: 1, piezas: {}, revisados: [], tanda: null };
  return { version: 1, piezas: j.piezas && typeof j.piezas === 'object' ? j.piezas : {}, revisados: Array.isArray(j.revisados) ? j.revisados : [], tanda: j.tanda && Array.isArray(j.tanda.etapas) ? j.tanda : null };
}

/* Los documentos de pendientes guardan además de qué partes se componen (`partes`: huellas de alumnado, familia, tutor y texto): así se dice qué ha cambiado. */
const MOTIVOS_PARTES = { a: 'han cambiado las materias pendientes', f: 'han cambiado los tutores legales', t: 'ha cambiado el tutor/a', x: 'ha cambiado el texto de las hojas' };
const motivoDePartes = (antes, ahora) => Object.keys(MOTIVOS_PARTES).filter((k) => antes[k] !== undefined && ahora[k] !== undefined && antes[k] !== ahora[k]).map((k) => MOTIVOS_PARTES[k]).join(', ');

/* El estado de las unidades de una etapa. `existentes`: nombres de los PDF que hay en la carpeta del curso; `nombreDe(unidad)`: el nombre de su PDF; `membrete`: la huella del membrete ('' si no hay).
   Devuelve [{ unidad, estado: 'Al día' | 'Falta' | 'Ha cambiado', motivo }]. Falta: nunca se hizo o su PDF no está. Ha cambiado: se hizo, está, y lo de ahora no es lo de entonces. */
export function estadoDeUnidades(unidades, etapa, guardado, existentes, nombreDe, membrete) {
  const g = estadoGuardado(guardado);
  return unidades.map((u) => {
    const p = g.piezas[claveDePieza(etapa, u.unidad)];
    if (!p || existentes.indexOf(nombreDe(u.unidad)) === -1) return { unidad: u.unidad, estado: 'Falta', motivo: '' };
    if (p.huellaDatos === u.huellaDatos && (p.membrete || '') === (membrete || '')) return { unidad: u.unidad, estado: 'Al día', motivo: '' };
    let motivo = 'han cambiado datos del alumnado';
    if (p.huellaIds !== u.huellaIds) motivo = u.n > p.n ? (u.n - p.n === 1 ? 'un alumno nuevo' : (u.n - p.n) + ' alumnos nuevos') : u.n < p.n ? (p.n - u.n === 1 ? 'un alumno menos' : (p.n - u.n) + ' alumnos menos') : 'cambia el alumnado de la unidad';
    else if (p.huellaDatos === u.huellaDatos) motivo = 'ha cambiado el membrete';
    else if (u.partes && p.partes) motivo = motivoDePartes(p.partes, u.partes) || motivo;
    return { unidad: u.unidad, estado: 'Ha cambiado', motivo };
  });
}

/* Cuántas unidades hay en cada estado y cuántas hay que hacer (las que faltan y las que han cambiado). */
export function resumenDe(estados) {
  const r = { alDia: 0, falta: 0, cambiado: 0, total: estados.length };
  estados.forEach((e) => { if (e.estado === 'Al día') r.alDia++; else if (e.estado === 'Falta') r.falta++; else r.cambiado++; });
  r.porHacer = r.falta + r.cambiado;
  return r;
}

/* Lo guardado de una pieza al hacerla. */
export const piezaNueva = (u, membrete, cuando) => Object.assign({ huellaDatos: u.huellaDatos, huellaIds: u.huellaIds, n: u.n, membrete: membrete || '', cuando: cuando || '' }, u.partes ? { partes: u.partes } : {});

/* Los avisos que aún no se han marcado como «Revisado, no es error». */
export const avisosSinRevisar = (avisos, guardado) => avisos.filter((a) => estadoGuardado(guardado).revisados.indexOf(a.clave) === -1);
