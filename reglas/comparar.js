/* Comparar las cifras de la app nueva con las de la app de hoy. Solo hace cuentas: recibe las fichas ya montadas de esta app y los alumnos de `ALUMNADO-BD.json` (lo que dejó la app de hoy en el Centro de datos)
   y cuenta, dato a dato, cuántos alumnos difieren y cuáles son (`id`, curso, unidad y los dos valores). No sabe de nombres: los pone la pantalla, solo para mostrarlos. */
export const DATOS = [
  { clave: 'pil', etiqueta: 'PIL' }, { clave: 'repeticiones', etiqueta: 'Repeticiones totales' }, { clave: 'noPodraRepetir', etiqueta: 'No podrá repetir este curso' },
  { clave: 'agotaPermanencias', etiqueta: 'Ha agotado las dos permanencias' }, { clave: 'materiasNoSuperadas', etiqueta: 'Suspensas del curso que repite' }, { clave: 'neae', etiqueta: 'NEAE (necesidades)' },
  { clave: 'medidasRecursos', etiqueta: 'Medidas y recursos' }];

/* Un valor, como texto sin espacios de más: vacío, nulo e indefinido son lo mismo; una lista, sus elementos con coma. */
const limpio = (v) => String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
export const comoTexto = (v) => (v === true ? 'SÍ' : v === false ? 'NO' : Array.isArray(v) ? v.map(limpio).filter(Boolean).join(', ') : limpio(v));

/* «?» de esta app y vacío de la app de hoy (que deja vacío lo que no sabe) son lo mismo. */
const sinDato = (t) => (t === '?' ? '' : t);

/* Lo que esta app dice de cada dato para una ficha ya montada (reglas/ficha.js): { pil, repeticiones, … } o null si no es una ficha de un alumno actual. */
export function datosDeFicha(f) {
  if (!f || f.antiguo || !f.trayectoria) return null;
  return { pil: f.trayectoria.pil, repeticiones: f.trayectoria.repeticionesTotales, noPodraRepetir: f.trayectoria.noPodra, agotaPermanencias: f.trayectoria.agotadas,
    materiasNoSuperadas: f.notas.noSuperadas, neae: f.neae.necesidades, medidasRecursos: f.neae.medidas };
}

export const PORQUE_BAJA = 'Este curso tiene la matrícula anulada o trasladada';
export const PORQUE_SIN_EXPEDIENTE = 'Falta su expediente de Secundaria (aviso en su ficha)';
/* `nuevas`: [{ id, curso, unidad, sinExpediente (su ficha lleva el aviso «Hace falta su expediente de Secundaria»), datos: datosDeFicha }]; `deHoy`: [{ idEscolar, datos }] de ALUMNADO-BD.json;
   `bajas`: los números de quienes este curso tienen la matrícula anulada o trasladada (no están en `nuevas`).
   Devuelve { comparados, soloNueva, soloHoy, listaSoloNueva, listaSoloHoy: [{ id, curso, unidad, porQue }], filas: [{ clave, etiqueta, comparados, distintos, porCurso: { '2º': n }, lista: [{ id, curso, unidad, nueva, hoy, porQue }] }] }.
   `porQue` solo está cuando el código lo confirma. Cada lista sale ordenada por curso, unidad e id. */
const orden = (a, b) => (a.curso || '').localeCompare(b.curso || '', 'es') || (a.unidad || '').localeCompare(b.unidad || '', 'es') || String(a.id).localeCompare(String(b.id), 'es', { numeric: true });
export function compararConHoy(nuevas, deHoy, bajas) {
  const baja = {};
  (bajas || []).forEach((id) => { baja[String(id)] = true; });
  const hoy = {}, antiguos = {};
  (deHoy || []).forEach((a) => { hoy[String(a.idEscolar)] = a.datos || {}; if (a.matriculado === false) antiguos[String(a.idEscolar)] = true; });
  const filas = DATOS.map((d) => ({ clave: d.clave, etiqueta: d.etiqueta, comparados: 0, distintos: 0, porCurso: {}, lista: [] }));
  let comparados = 0;
  const listaSoloNueva = [];
  const vistos = {};
  (nuevas || []).forEach(function (n) {
    const h = hoy[String(n.id)];
    if (!h) { listaSoloNueva.push({ id: n.id, curso: n.curso || '', unidad: n.unidad || '' }); return; }
    vistos[String(n.id)] = true; comparados++;
    filas.forEach(function (fila) {
      fila.comparados++;
      const nueva = comoTexto(n.datos[fila.clave]), antes = comoTexto(h[fila.clave]);
      if (sinDato(nueva) !== antes) { fila.distintos++; fila.porCurso[n.curso || '—'] = (fila.porCurso[n.curso || '—'] || 0) + 1; fila.lista.push(Object.assign({ id: n.id, curso: n.curso || '', unidad: n.unidad || '', nueva: nueva, hoy: antes }, fila.clave === 'pil' && nueva === '?' && n.sinExpediente ? { porQue: PORQUE_SIN_EXPEDIENTE } : {})); }
    });
  });
  const listaSoloHoy = Object.keys(hoy).filter((id) => !vistos[id] && !antiguos[id]).map((id) => Object.assign({ id: id, curso: comoTexto(hoy[id].curso), unidad: comoTexto(hoy[id].unidad) }, baja[id] ? { porQue: PORQUE_BAJA } : {}));
  filas.forEach((f) => f.lista.sort(orden)); listaSoloNueva.sort(orden); listaSoloHoy.sort(orden);
  return { comparados: comparados, soloNueva: listaSoloNueva.length, soloHoy: listaSoloHoy.length, listaSoloNueva: listaSoloNueva, listaSoloHoy: listaSoloHoy, filas: filas };
}
