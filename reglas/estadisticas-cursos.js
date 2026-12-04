/* Estadísticas: los cursos escolares y «Materias de cada alumno». Solo hace cuentas: de las fichas ya montadas saca el alumnado de este curso, el de los cursos anteriores (solo los pocos datos que da el histórico de
   cada alumno) y las filas de materias. No importa nada ni sabe de pantallas ni de carpetas: el catálogo (reglas/estadisticas-catalogo.js) se le pasa en `C`, como hace `componerFicha` con las demás reglas.
   «Curso escolar» es un dato más: los cursos anteriores salen con `existe` (los datos que sí hay) y el resto de casillas dicen «sin dato», nunca 0. De más de diez años atrás no se ofrece nada. */
export const ANOS_ATRAS = 10;
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());

/* Los renglones de cursos pasados de un alumno, uno por año: el primero de la matrícula en este centro que cuenta; si todos son anulaciones o traslados, el primero con el resultado vacío.
   Devuelve [{ a, r (renglón o null), n, u }]. */
function renglonesPasados(ficha, ano) {
  const por = {};
  (ficha.historico || []).forEach((r) => { if (r.o === 'R' && r.a < ano && r.a >= ano - ANOS_ATRAS) (por[r.a] = por[r.a] || []).push(r); });
  return Object.keys(por).map((a) => {
    const filas = por[a], util = filas.filter((r) => r.r !== 'anulada' && r.r !== 'traslado')[0];
    return { a: Number(a), r: util || null, n: (util || filas[0]).n, u: (util || filas[0]).u };
  });
}

/* Los cursos que se pueden elegir, del más antiguo al más nuevo: el de hoy y los anteriores con algún alumno. `fichas`: las de este curso y las de quien ya se fue. */
export function cursosDisponibles(C, fichas, ctx) {
  const anos = {}; anos[ctx.ano] = true;
  (fichas || []).forEach((f) => { renglonesPasados(f, ctx.ano).forEach((x) => { anos[x.a] = true; }); });
  return Object.keys(anos).map(Number).sort((x, y) => x - y).map((a) => C.anoTexto(a));
}

/* Los alumnos de los cursos anteriores, por curso: { '25-26': [{ k, n, u, c, v }] }. Solo llevan los datos de `EN_HISTORIAL`; el resto del vector queda vacío. */
export function alumnosHistorial(C, fichas, ctx, R, cat, cursos) {
  const salida = {};
  (fichas || []).forEach((f) => {
    renglonesPasados(f, ctx.ano).forEach((x) => {
      const curso = C.anoTexto(x.a);
      if (cursos && cursos.indexOf(curso) === -1) return;
      const nivel = C.nivelDe(x.n, R), res = C.resultadoDe(x.r);
      const valores = { cursoEscolar: curso, ensenanza: C.ensenanzaDe(nivel), nivel: nivel, unidad: texto(x.u), sexo: C.sexoDe(f.basicos && f.basicos.sexo), resultadoCurso: res, repitioEseCurso: C.repitioDe(res) };
      (salida[curso] = salida[curso] || []).push({ k: 'id:' + f.id, n: f.nombre || String(f.id), u: texto(x.u), c: curso, v: C.vectorDe(cat, valores) });
    });
  });
  return salida;
}
/* Lo que existe de cada curso anterior: { '25-26': [claves] }. Este curso no va (null = todo). */
export function existeDe(C, cursos, ctx) { const e = {}; (cursos || []).forEach((c) => { if (c !== ctx.curso) e[c] = C.EN_HISTORIAL.slice(); }); return e; }

/* «MAT 1º» → { materia: 'MAT', curso: '1º ESO' }; «FYQ 2º BACH» se queda; sin curso, solo la materia. */
export function pendienteDeTexto(t, R, C) {
  const m = /^(.*?)\s+([1-4]\s*º(?:\s*(?:ESO|BACH\w*))?)$/i.exec(texto(t));
  return m ? { materia: m[1].trim(), curso: C.nivelDe(m[2].replace(/\s+/g, ' '), R) } : { materia: texto(t), curso: '' };
}
export const situacionDe = (s) => { const n = texto(s).toUpperCase(); return n === 'MATR' ? 'Matriculada' : n === 'CONV' ? 'Convalidada' : n === 'APRO' ? 'Aprobada' : n; };

/* Una fila por alumno y materia de este curso: lo que está matriculado, las pendientes y las notas de los cursos pasados. Cada fila lleva todos los datos del alumno y los de la materia; en este conjunto
   «Curso escolar» es el de la nota o la matrícula de esa fila. `entradas`: como en `alumnosActuales`. */
export function filasDeMaterias(C, entradas, ctx, R, cat) {
  const filas = [];
  entradas.forEach((e) => {
    const f = e.ficha, d = (e.registro && e.registro.datos) || {}, base = C.valoresDe(e, ctx, R), nivel = base.nivel;
    const poner = (extra) => filas.push({ k: 'id:' + f.id, n: f.nombre, u: texto(f.basicos && f.basicos.unidad), c: ctx.curso, v: C.vectorDe(cat, Object.assign({}, base, { nota: null, situacion: '' }, extra)) });
    (Array.isArray(d.materias) ? d.materias : []).forEach((m) => {
      const nombre = texto(m && typeof m === 'object' ? m.materia : m), sit = m && typeof m === 'object' ? m.situacion : '';
      if (nombre && R.matriculada(sit)) poner({ materia: nombre, cursoMateria: nivel, queEs: C.QUE_ES.matriculada, situacion: situacionDe(sit) });
    });
    (base.asignaturasPendientes || []).forEach((p) => { const q = pendienteDeTexto(p, R, C); poner({ materia: q.materia, cursoMateria: q.curso, queEs: C.QUE_ES.pendiente }); });
    const mh = f.mh || {};
    Object.keys(mh).sort().forEach((ano) => {
      const a = parseInt(ano, 10), reng = (f.historico || []).filter((r) => r.a === a)[0], n = reng ? C.nivelDe(reng.n, R) : '';
      ((mh[ano] && mh[ano].m) || []).forEach((x) => {
        const nota = C.numeroDe(x[1]);
        poner({ cursoEscolar: C.anoTexto(a), materia: texto(x[0]), cursoMateria: n, queEs: C.QUE_ES.nota, nota: nota, aprobada: nota === null ? '' : nota >= 5 ? 'Sí' : 'No' });
      });
    });
  });
  return filas;
}

/* Los datos que se dan a reglas/estadisticas.js. `P`: { conjunto ('alumnado' | 'materias'), cursos (los elegidos), op, ctx, R, entradas (este curso), fichasTodas (este curso y los que ya no están) }.
   Con «Materias de cada alumno» solo hay este curso. */
export function datosDe(C, P) {
  if (P.conjunto === 'materias') { const cat = C.catalogoMaterias(P.op); return { catalogo: cat, conjunto: 'materias', existe: {}, alumnos: filasDeMaterias(C, P.entradas, P.ctx, P.R, cat) }; }
  const cat = C.catalogo(P.op), elegidos = P.cursos && P.cursos.length ? P.cursos : [P.ctx.curso];
  let alumnos = elegidos.indexOf(P.ctx.curso) !== -1 ? C.alumnosActuales(P.entradas, P.ctx, P.R, cat) : [];
  const hist = alumnosHistorial(C, P.fichasTodas, P.ctx, P.R, cat, elegidos);
  elegidos.forEach((c) => { if (hist[c]) alumnos = alumnos.concat(hist[c]); });
  return { catalogo: cat, conjunto: 'alumnado', existe: existeDe(C, elegidos, P.ctx), alumnos: alumnos };
}
