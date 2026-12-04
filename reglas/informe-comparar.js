/* Comparar los informes por unidad con los de la app de hoy. Solo hace cuentas: recibe las columnas de matrícula de cada alumno de esta app y los alumnos de `ALUMNADO-BD.json` y cuenta, por unidad, los alumnos de
   cada informe y, por columna, cuántos alumnos difieren (con la lista). Un valor se compara como lista de abreviaturas, sin importar con qué se unan (« / », espacio o coma). No importa nada. */
export const COLUMNAS = [
  { clave: 'opt', etiqueta: 'OPT', nueva: (c) => c.opt, hoy: (d) => d.opt },
  { clave: 'fr', etiqueta: 'EXENTO FR', nueva: (c) => (String(c.fr || '').trim().toUpperCase() === 'ALCT' ? 'SÍ' : ''), hoy: (d) => (String(d.frAlct || '').trim().toUpperCase() === 'ALCT' ? 'SÍ' : '') },
  { clave: 'rel', etiqueta: 'REL/At.', nueva: (c) => c.rel, hoy: (d) => d.religion },
  { clave: 'itinerario', etiqueta: 'ITINERARIO', nueva: (c) => [c.mat, c.opc1, c.opc2, c.opc3, c.opc4].join(' '), hoy: (d) => [d.mat, d.opc1, d.opc2, d.opc3, d.opc4].map(trozos).join(' ') },
  { clave: 'matricula', etiqueta: 'MATRÍCULA', soloBach: true, nueva: (c) => c.matricula, hoy: (d) => d.comprobacionMatricula },
  { clave: 'modalidad', etiqueta: 'MODALIDAD', nueva: (c) => c.modalidad, hoy: (d) => d.materiasModalidad },
  { clave: 'optativas', etiqueta: 'OPTATIVAS', nueva: (c) => c.optativas, hoy: (d) => d.optativas }
];
function trozos(v) { return (Array.isArray(v) ? v.join(' ') : String(v === null || v === undefined ? '' : v)).split(/[\s,\/]+/).filter(Boolean).join(' '); }
/* Por qué difiere, solo cuando el código de las dos apps lo confirma; si no, vacío. «Sin reparto definitivo» sale cuando hay copia del reparto de Jefatura y el alumno no está en ella (reglas/matricula-bach.js). */
export const PORQUE_OTRA_MODALIDAD = 'Cursa una materia de otra modalidad; la app de hoy no la ve';
const mayus = (t) => trozos(t).toUpperCase().split(' ').filter(Boolean);
/* `a.otraModalidad`: [{ materia, abrev }] las materias del alumno de otra modalidad (reglas/oferta.js). En MATRÍCULA, si una de ellas está entre las que «sobran»; en OPTATIVAS, si una de ellas está aquí y no en la app de hoy. */
function porQueInforme(clave, nueva, hoy, a) {
  if (clave === 'matricula' && nueva === 'Sin reparto definitivo') return 'No está en la copia del reparto de Jefatura';
  const otras = ((a && a.otraModalidad) || []).map((x) => String(x.abrev || '').toUpperCase()).filter(Boolean);
  if (!otras.length) return '';
  if (clave === 'optativas') { const aqui = mayus(nueva), alli = mayus(hoy); return otras.some((x) => aqui.indexOf(x) !== -1 && alli.indexOf(x) === -1) ? PORQUE_OTRA_MODALIDAD : ''; }
  if (clave === 'matricula') { const t = mayus(nueva), i = t.findIndex((x) => x === 'SOBRA' || x === 'SOBRAN'), sobran = i === -1 ? [] : t.slice(i + 1); return sobran.length && sobran.every((x) => otras.indexOf(x) !== -1) ? PORQUE_OTRA_MODALIDAD : ''; }
  return '';
}
const igual = (a, b) => trozos(a) === trozos(b);
const etapaDeHoy = (curso) => (/bach/i.test(String(curso || '')) ? 'BACH' : /^\s*[1-4]\s*º/.test(String(curso || '')) ? 'ESO' : '');

/* `alumnos`: [{ id, curso, unidad, cols, otraModalidad }]; `deHoy`: [{ idEscolar, datos }]. Devuelve { unidades: [{ unidad, nueva, hoy }], filas: [{ clave, etiqueta, comparados, distintos, lista: [{ id, curso, unidad, nueva, hoy }] }] }. */
export function compararInformes(alumnos, deHoy) {
  const hoy = Object.create(null), u = Object.create(null);
  (deHoy || []).forEach((a) => {
    hoy[String(a.idEscolar)] = a.datos || {};
    const d = a.datos || {}, un = String(d.unidad || '').replace(/\s+/g, ' ').trim();
    if (un && etapaDeHoy(d.curso) && a.matriculado !== false) (u[un] = u[un] || { unidad: un, nueva: 0, hoy: 0 }).hoy++;
  });
  const filas = COLUMNAS.map((c) => ({ clave: c.clave, etiqueta: c.etiqueta, comparados: 0, distintos: 0, lista: [] }));
  (alumnos || []).forEach((a) => {
    if (a.unidad) (u[a.unidad] = u[a.unidad] || { unidad: a.unidad, nueva: 0, hoy: 0 }).nueva++;
    const d = hoy[String(a.id)];
    if (!d) return;
    COLUMNAS.forEach((c, i) => {
      if (c.soloBach && etapaDeHoy(a.curso) !== 'BACH') return;
      filas[i].comparados++;
      const n = c.nueva(a.cols || {}), o = c.hoy(d);
      if (!igual(n, o)) { filas[i].distintos++; filas[i].lista.push({ id: a.id, curso: a.curso, unidad: a.unidad, nueva: trozos(n) || '—', hoy: trozos(o) || '—', porQue: porQueInforme(c.clave, trozos(n), trozos(o), a) }); }
    });
  });
  return { unidades: Object.keys(u).sort().map((k) => u[k]), filas };
}
