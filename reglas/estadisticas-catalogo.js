/* El catálogo de datos de Estadísticas: UNA línea por dato (clave, etiqueta, apartado, tipo) y cómo sale cada valor de la ficha de un alumno de este curso. Solo hace cuentas: recibe fichas ya montadas
   (reglas/ficha.js) y devuelve alumnos para reglas/estadisticas.js. No importa nada ni sabe de pantallas, carpetas ni PDF. Las claves son las de la app de hoy (una que ha salido NUNCA se quita ni se renombra:
   las consultas guardadas la usan); la etiqueta sí se puede cambiar. Tipos: texto, sino ('Sí' | 'No' | 'No aplica' | '' sin dato), numero, lista (un alumno cuenta una vez en cada valor).
   NUNCA entran: teléfonos, correos, DNI/NIE, domicilio, tutores legales, custodia, familia numerosa, fecha de nacimiento completa, observaciones, notas de la ficha, situación familiar ni ningún texto libre escrito por una persona.
   NO se ofrecen (la app nueva aún no los da, y no se inventan): «La matrícula cuadra» (llega con Matrícula y agrupamiento), «Repetía el año pasado», «Repeticiones en Primaria»,
   «Nacionalidad», «Localidad de nacimiento» y «Modalidad» (no están en lo que da el Centro de datos). */
export const PROHIBIDOS = ['Teléfono', 'Correo', 'DNI', 'Domicilio', 'Custodia', 'Familia numerosa', 'Fecha de nacimiento', 'Observaciones', 'Situación familiar'];
/* Los datos que también existen de los cursos anteriores (los saca el histórico de cursos de cada alumno). */
export const EN_HISTORIAL = ['cursoEscolar', 'ensenanza', 'nivel', 'unidad', 'sexo', 'resultadoCurso', 'repitioEseCurso'];
/* `req`: lo que hace falta para poder ofrecerlo: 'oferta' (OFERTA.json), 'marcas' (la carpeta de la app y quién eres) o 'tutores' (el conjunto `tutorias` del Centro de datos). */
const C = (clave, etiqueta, apartado, tipo, extra) => Object.assign({ clave, etiqueta, apartado, tipo }, extra || {});
export const CAMPOS = [
  C('cursoEscolar', 'Curso escolar', 'Matrícula', 'texto', { orden: 'curso' }), C('ensenanza', 'Enseñanza', 'Matrícula', 'texto'), C('nivel', 'Nivel', 'Matrícula', 'texto', { orden: 'nivel' }),
  C('unidad', 'Unidad', 'Matrícula', 'texto', { orden: 'unidad' }), C('tutorUnidad', 'Tutor o tutora de la unidad', 'Matrícula', 'texto', { req: 'tutores' }), C('estadoMatricula', 'Estado de la matrícula', 'Matrícula', 'texto'),
  C('numAsignaturas', 'Número de asignaturas', 'Matrícula', 'numero'), C('bilingue', 'Bilingüe', 'Matrícula', 'sino', { req: 'marcas' }),
  C('sexo', 'Sexo', 'Identidad', 'texto'), C('edad', 'Edad a 31 de diciembre', 'Identidad', 'numero'), C('anoNacimiento', 'Año de nacimiento', 'Identidad', 'texto', { orden: 'numero' }),
  C('resultadoCurso', 'Resultado del curso', 'Trayectoria', 'texto'), C('repitioEseCurso', 'Repitió ese curso', 'Trayectoria', 'sino'), C('repiteEsteCurso', 'Repite este curso', 'Trayectoria', 'sino'),
  C('repeticionesTotales', 'Repeticiones totales', 'Trayectoria', 'numero'), C('repeticionesEso', 'Repeticiones en la ESO', 'Trayectoria', 'numero'), C('pil', 'Ya no puede repetir (PIL)', 'Trayectoria', 'sino'),
  C('suspensosAnoPasado', 'Suspensos el año pasado', 'Trayectoria', 'numero'), C('tresSuspensas', 'Tres o más suspensas el año pasado', 'Trayectoria', 'sino'),
  C('tienePendiente', 'Tiene alguna pendiente', 'Materias pendientes', 'sino'), C('numPendientes', 'Número de pendientes', 'Materias pendientes', 'numero'),
  C('asignaturasPendientes', 'Asignaturas pendientes', 'Materias pendientes', 'lista'), C('materiasNoSuperadas', 'Suspensas del curso que repite', 'Materias pendientes', 'lista'),
  C('diversificacion', 'Diversificación', 'Atención a la diversidad', 'sino'), C('tieneNeae', 'Tiene NEAE', 'Atención a la diversidad', 'sino'), C('neae', 'NEAE', 'Atención a la diversidad', 'texto'), C('medidasRecursos', 'Medidas y recursos', 'Atención a la diversidad', 'lista'),
  C('religion', 'Religión o Atención educativa', 'Materias de este curso', 'texto', { req: 'oferta' }), C('optativa', 'Optativa', 'Materias de este curso', 'texto', { req: 'oferta' }),
  C('francesAlct', 'Francés o ALCT', 'Materias de este curso', 'texto', { req: 'oferta' }), C('matematicas', 'Matemáticas', 'Materias de este curso', 'texto', { req: 'oferta' }),
  C('optativas', 'Optativas', 'Materias de este curso', 'lista', { req: 'oferta' }), C('materiasModalidad', 'Materias de modalidad', 'Materias de este curso', 'lista', { req: 'oferta' }),
  C('materiasMatriculadas', 'Materias matriculadas', 'Materias de este curso', 'lista'),
  C('centroProcedencia', 'Centro de procedencia', 'Procedencia', 'texto'), C('centrosSecundaria', 'Centros en Secundaria', 'Procedencia', 'texto'),
  C('conflictivo', 'Marcado como conflictivo', 'Jefatura', 'sino', { req: 'marcas' })
];
/* Los datos de «Materias de cada alumno»: se añaden a todos los del alumno. */
export const CAMPOS_MATERIAS = [C('materia', 'Materia', 'La materia', 'texto'), C('cursoMateria', 'Curso de la materia', 'La materia', 'texto', { orden: 'nivel' }), C('queEs', 'Qué es', 'La materia', 'texto'),
  C('situacion', 'Situación en Séneca', 'La materia', 'texto'), C('nota', 'Nota', 'La materia', 'numero'), C('aprobada', 'Aprobada', 'La materia', 'sino')];
export const QUE_ES = { matriculada: 'Matriculada este curso', pendiente: 'Pendiente de un curso anterior', nota: 'Nota de un curso pasado' };

/* El catálogo que se ofrece. `op`: { oferta, marcas, tutores } (true si se puede dar ese dato). Sin las funciones ni `req`. */
export function catalogo(op) {
  const o = op || {};
  return CAMPOS.filter((c) => !c.req || o[c.req] === true).map((c) => { const d = { clave: c.clave, etiqueta: c.etiqueta, apartado: c.apartado, tipo: c.tipo }; if (c.orden) d.orden = c.orden; return d; });
}
export const catalogoMaterias = (op) => catalogo(op).concat(CAMPOS_MATERIAS.map((c) => { const d = { clave: c.clave, etiqueta: c.etiqueta, apartado: c.apartado, tipo: c.tipo }; if (c.orden) d.orden = c.orden; return d; }));

const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());
const sinTilde = (t) => texto(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const numeroDe = (v) => { const t = texto(v).replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };
const siNo = (v) => { const n = sinTilde(v); return n === 'si' ? 'Sí' : n === 'no' ? 'No' : ''; };
export function sexoDe(v) { const t = texto(v), n = sinTilde(t); return n === 'h' || n === 'hombre' || n === 'masculino' ? 'Hombre' : n === 'm' || n === 'mujer' || n === 'femenino' ? 'Mujer' : t; }
/* «3º» → «3º ESO»; «2º de E.S.O.» → «2º ESO» (con la regla del histórico, que pasa quien llama). */
export function nivelDe(curso, R) { const t = texto(curso), m = /^([1-4])\s*º$/.exec(t); return m ? m[1] + 'º ESO' : R.nivelDeTexto(t); }
export const ensenanzaDe = (nivel) => (/BACH/.test(nivel) ? 'Bachillerato' : /ESO/.test(nivel) ? 'ESO' : nivel);
/* 2025 → «25-26». */
export const anoTexto = (a) => String(a % 100).padStart(2, '0') + '-' + String((a + 1) % 100).padStart(2, '0');
const RESULTADOS = { promociona: 'Promociona', repite: 'Repite', titula: 'Titula', anulada: 'Anulada', traslado: 'Traslado', en_curso: 'En curso' };
export function resultadoDe(r) { if (!r) return ''; const t = RESULTADOS[r.r] || (r.r === 'otro' ? texto(r.t) || 'Otro' : ''); return t ? t + (r.d ? ' (deducido)' : '') : ''; }
export const repitioDe = (res) => (!res || res === 'En curso' ? '' : /^Repite/.test(res) ? 'Sí' : 'No');
/* «3: MAT 1º, LCL 1º» → ['MAT 1º', 'LCL 1º']; «?» y vacío → []. */
function listaTrasDosPuntos(t) { t = texto(t); if (!t || t === '?') return []; const i = t.indexOf(':'), r = []; (i === -1 ? t : t.slice(i + 1)).split(',').forEach((x) => { x = x.trim(); if (x && x !== '?' && r.indexOf(x) === -1) r.push(x); }); return r; }
const listaDeTexto = (t) => { const r = []; texto(t).split(/[\/,;]/).forEach((x) => { x = x.trim(); if (x && r.indexOf(x) === -1) r.push(x); }); return r; };

/* Los valores de un alumno de este curso, por clave. `ent`: { ficha, registro, marcas (o null), col(nombreColumna) → [abreviaturas] (o nada) }; `ctx`: { curso ('26-27'), ano (2026), tutores: { unidad: nombre } };
   `R`: { nivelDeTexto, matriculada } (las traen las reglas del histórico y de la oferta). */
export function valoresDe(ent, ctx, R) {
  const f = ent.ficha, d = (ent.registro && ent.registro.datos) || {}, t = f.trayectoria || {}, interno = t.interno || {}, nivel = nivelDe(f.curso, R), bach = /BACH/.test(nivel), esEso = t.etapa === 'eso' && !t.sinHistorico;
  const hoy = (f.historico || []).filter((r) => r.a === ctx.ano && r.o === 'R')[0], res = resultadoDe(hoy) || 'En curso', pend = (f.notas && f.notas.pendientes) || { n: 0, texto: '' };
  const mats = (Array.isArray(d.materias) ? d.materias : []).filter((m) => R.matriculada(m && typeof m === 'object' ? m.situacion : ''));
  const nombres = []; mats.forEach((m) => { const n = texto(m && typeof m === 'object' ? m.materia : m); if (n && nombres.indexOf(n) === -1) nombres.push(n); });
  const col = (c) => (ent.col ? ent.col(c) || [] : []), susp = typeof interno.suspPasado === 'number' ? interno.suspPasado : null, neae = f.neae || {}, m = ent.marcas;
  return {
    cursoEscolar: ctx.curso, ensenanza: ensenanzaDe(nivel), nivel: nivel, unidad: texto(f.basicos && f.basicos.unidad), tutorUnidad: texto((ctx.tutores || {})[texto(f.basicos && f.basicos.unidad)]),
    estadoMatricula: texto(f.matricula && f.matricula.estado), numAsignaturas: mats.length ? mats.length : null, bilingue: bach ? 'No aplica' : m ? (m.bilingue ? 'Sí' : 'No') : '',
    sexo: sexoDe((f.basicos && f.basicos.sexo) || d.sexo), edad: numeroDe(f.basicos && f.basicos.edad), anoNacimiento: ((/(\d{4})/.exec(texto(f.basicos && f.basicos.fechaNacimiento)) || [])[1]) || '',
    resultadoCurso: res, repitioEseCurso: repitioDe(res), repiteEsteCurso: siNo(t.repiteActual), repeticionesTotales: numeroDe(t.repeticionesTotales), repeticionesEso: esEso ? numeroDe(d.repeticionesEso) : null,
    pil: bach ? 'No aplica' : siNo(t.pil), suspensosAnoPasado: susp, tresSuspensas: susp === null ? '' : susp >= 3 ? 'Sí' : 'No',
    tienePendiente: pend.n > 0 ? 'Sí' : 'No', numPendientes: pend.n || 0, asignaturasPendientes: listaTrasDosPuntos(pend.texto), materiasNoSuperadas: listaTrasDosPuntos(f.notas && f.notas.noSuperadas),
    diversificacion: bach ? 'No aplica' : f.diversificacion === true ? 'Sí' : 'No', tieneNeae: texto(neae.necesidades) ? 'Sí' : 'No', neae: texto(neae.necesidades), medidasRecursos: listaDeTexto(neae.medidas),
    religion: col('REL/Atedu').join(' / '), optativa: col('OPT').join(' / '), francesAlct: col('FR -> ALCT').join(' / '), matematicas: col('MAT').join(' / '), optativas: col('OPTATIVAS'), materiasModalidad: col('MAT. MODALIDAD'),
    materiasMatriculadas: nombres, centroProcedencia: texto(t.colegioProcedencia), centrosSecundaria: texto(t.centrosAnteriores), conflictivo: m ? (m.conflictivo ? 'Sí' : 'No') : ''
  };
}
/* Un valor por dato del catálogo, en su orden (lo que espera reglas/estadisticas.js). */
export const vectorDe = (cat, valores) => cat.map((c) => { const v = valores[c.clave]; return v === undefined ? (c.tipo === 'lista' ? [] : c.tipo === 'numero' ? null : '') : v; });

/* Los alumnos de este curso: { k, n, u, c, v }. `entradas`: [{ ficha, registro, marcas, col }] solo de los matriculados (los que cuentan como alumnado de este curso). */
export function alumnosActuales(entradas, ctx, R, cat) {
  return entradas.map((e) => ({ k: 'id:' + e.ficha.id, n: e.ficha.nombre, u: texto(e.ficha.basicos && e.ficha.basicos.unidad), c: ctx.curso, v: vectorDe(cat, valoresDe(e, ctx, R)) }));
}
