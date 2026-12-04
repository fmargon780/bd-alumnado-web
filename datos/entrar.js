/* Quién usa la app en este ordenador, como en el Gestor de asuntos: se elige una vez y se recuerda. Las personas salen de la parte `personal` del Centro de datos. */
const CLAVE = 'bd-alumnado:quien';

/* Las personas del curso de hoy (o del más nuevo que haya): [{ id, nombre }], por nombre. `lector` como en datos/centro-de-datos.js. */
export async function personasDelCentro(lector, indice) {
  const partes = (indice.hechos || []).filter(function (h) { return h.conjunto === 'personal' && h.parte === 'curso'; });
  const parte = partes.filter(function (h) { return h.cursoEscolar === indice.cursoActual; })[0] || partes.sort(function (a, b) { return a.cursoEscolar < b.cursoEscolar ? 1 : -1; })[0];
  if (!parte) return [];
  const p = await lector.json(parte.ruta);
  return (p.registros || []).map(function (r) { const d = r.datos || {}; return { id: r.id, nombre: d.empleado || [d.apellidos, d.nombre].filter(Boolean).join(', ') }; })
    .filter(function (x) { return x.nombre; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
}

export function quienRecordado(almacen) {
  try { const t = (almacen || localStorage).getItem(CLAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
export function recordarQuien(persona, almacen) {
  try { (almacen || localStorage).setItem(CLAVE, JSON.stringify({ id: persona.id, nombre: persona.nombre })); return true; } catch (e) { return false; }
}
export function olvidarQuien(almacen) { try { (almacen || localStorage).removeItem(CLAVE); } catch (e) { /* nada */ } }
