/* De lo que da el Centro de datos a la lista de alumnos que usa la app. El aula específica no lleva código propio: entra porque se toma a todo el que trae la parte (curso «Aula específica»). */
export function aAlumnos(centro) {
  const de = function (registros, antiguo) {
    return (registros || []).map(function (r) {
      const d = r.datos || {};
      return { id: r.id, nombre: d.alumno || [d.apellido1, d.apellido2].filter(Boolean).join(' ') + (d.nombre ? ', ' + d.nombre : ''), curso: d.curso || '', unidad: d.unidad || '', antiguo: antiguo || r.matriculado === false, matriculado: r.matriculado !== false };
    });
  };
  return de(centro.actuales, false).concat(de(centro.antiguos, true));
}

/* El registro de un alumno por su número de identificación escolar: primero entre los de este curso, después entre los antiguos; quien este curso tiene la matrícula anulada o trasladada (`matriculado: false`) cuenta como antiguo. Devuelve { registro, antiguo, baja (matrícula anulada o trasladada este curso) } o null. */
export function registroDe(centro, id) {
  const buscar = (lista) => (lista || []).filter(function (r) { return String(r.id) === String(id); })[0] || null;
  const a = buscar(centro.actuales);
  if (a) return { registro: a, antiguo: a.matriculado === false, baja: a.matriculado === false };
  const n = buscar(centro.antiguos);
  return n ? { registro: n, antiguo: true } : null;
}
