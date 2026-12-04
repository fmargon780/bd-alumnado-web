/* Comparar con la app de hoy las materias pendientes: por etapa (2º, 3º y 4º de ESO y 2º de Bachillerato), cuántos alumnos con pendientes y cuántas materias pendientes cuenta cada app, y en qué alumnos de los que están en las dos
   difiere el número. Solo hace cuentas: recibe lo de esta app (`nuevos`: [{ id, curso, unidad, n, deMatricula }], solo alumnos actuales y matriculados) y los alumnos de `ALUMNADO-BD.json` (`deHoy`: [{ idEscolar, datos: { curso, unidad, numPendientes, pendientes } }]). No importa nada. */
const num = (v) => { const t = String(v === null || v === undefined ? '' : v).trim().replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };
export const ETAPAS_PENDIENTES = [{ etapa: 'ESO', etiqueta: '2º, 3º y 4º de ESO' }, { etapa: 'BACH', etiqueta: '2º de Bachillerato' }];
const etapaDe = (curso) => { const t = String(curso || ''); return /^\s*[234]\s*º?\s*(de\s+)?(E\.?\s*S\.?\s*O\.?\b|$)/i.test(t) ? 'ESO' : /^\s*2\s*º?\s*(de\s+)?(BACH|Bachillerato)/i.test(t) ? 'BACH' : ''; };
/* Cuántas materias pendientes dice la app de hoy de un alumno: su número si lo trae; si no, las de la lista. */
export function pendientesDeHoy(d) {
  const x = d || {}, n = num(x.numPendientes);
  if (n !== null) return n;
  const p = x.pendientes;
  return Array.isArray(p) ? p.filter(Boolean).length : String(p || '').replace(/^\s*\d+\s*:/, '').split(/\s*,\s*/).filter((t) => t && t !== '?').length;
}
export function compararPendientes(nuevos, deHoy) {
  const hoy = Object.create(null), etapas = ETAPAS_PENDIENTES.map((e) => ({ etapa: e.etapa, etiqueta: e.etiqueta, alumnosNueva: 0, alumnosHoy: 0, materiasNueva: 0, materiasHoy: 0, comparados: 0, distintos: 0, lista: [] })), por = {};
  etapas.forEach((e) => { por[e.etapa] = e; });
  (deHoy || []).forEach((a) => {
    const d = a.datos || {}, et = etapaDe(d.curso);
    hoy[String(a.idEscolar)] = { n: pendientesDeHoy(d), etapa: et };
    if (et && hoy[String(a.idEscolar)].n > 0) { por[et].alumnosHoy++; por[et].materiasHoy += hoy[String(a.idEscolar)].n; }
  });
  (nuevos || []).forEach((a) => {
    const et = etapaDe(a.curso);
    if (!et) return;
    const e = por[et], n = a.n > 0 ? a.n : 0, h = hoy[String(a.id)];
    if (n > 0) { e.alumnosNueva++; e.materiasNueva += n; }
    if (!h || h.etapa !== et) return;
    e.comparados++;
    if (h.n !== n) { e.distintos++; e.lista.push({ id: a.id, curso: a.curso, unidad: a.unidad, nueva: String(n), hoy: String(h.n), porQue: a.deMatricula > 0 && n - a.deMatricula === h.n ? 'La app de hoy no cuenta las materias de un curso anterior de la matrícula' : '' }); }
  });
  return { etapas };
}
