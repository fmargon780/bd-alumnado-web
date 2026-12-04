/* La oferta de materias del centro y las columnas de matrícula de un alumno (OPT, FR → ALCT, REL/Atedu, MAT, OPC1 a OPC4, MAT. MODALIDAD y OPTATIVAS). Solo hace cuentas: recibe las filas de OFERTA.json
   y las materias de un alumno (como las da el Centro de datos: { materia, situacion }) y devuelve en qué columna va cada una (y, para la MATRÍCULA de Bachillerato, qué tiene el alumno y de qué modalidad es). No importa nada ni sabe de pantallas ni de carpetas.
   Copiada de `clasificarColumnasRegla_` (MatriculaReglas.gs), `leerMatricula` (Codigo.gs) y `leerMatriculaBac_` (Bachillerato.gs) de la app de hoy. */

/* Sin tildes, en minúsculas y con los espacios justos: así se comparan los nombres de las materias. */
export const normal = (v) => String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toLowerCase();
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());
const sinParentesis = (t) => normal(String(t === null || t === undefined ? '' : t).replace(/\([^)]*\)/g, ' '));

/* El curso de la oferta de un curso del Centro de datos: «2º ESO» → «2º»; «1º Bachillerato» → «1º BACH». Lo que no es ESO ni Bachillerato (aula específica…), ''. */
export function cursoDeOferta(curso) {
  const t = texto(curso), m = /^([1-4])\s*º?\s*(de\s+)?(E\.?\s*S\.?\s*O\.?\b|$)/i.exec(t), b = /^([12])\s*º?\s*(de\s+)?(BACH|Bachillerato)/i.exec(t);
  return m ? m[1] + 'º' : b ? b[1] + 'º BACH' : '';
}
export const etapaDeOferta = (cursoOferta) => (/BACH$/.test(cursoOferta) ? 'BACH' : cursoOferta ? 'ESO' : '');

/* Las filas de OFERTA.json en líneas por curso: { '3º': [{ curso, materia, quien, cuadro, abrev, jef, columna }] }. Sin curso o sin materia, la fila no cuenta. */
export function lineasDeOferta(filas) {
  const por = {};
  (Array.isArray(filas) ? filas : []).forEach((f) => {
    const curso = texto(f && f.curso), materia = texto(f && f.materia);
    if (!curso || !materia) return;
    (por[curso] = por[curso] || []).push({ curso, materia, quien: texto(f.quien), cuadro: texto(f.cuadro), abrev: texto(f.abrev) || materia, jef: texto(f.jef), columna: texto(f.columna) });
  });
  return por;
}

/* La línea de la oferta de un curso que corresponde a una materia: primero el nombre exacto; si no, el nombre sin lo que va entre paréntesis; si no, que la materia empiece o acabe por el nombre de la oferta
   (con el corte en un espacio). Solo se acepta un parecido si hay UNA sola candidata. Devuelve { linea, parecido } o { linea: null }. Con varias líneas del mismo nombre vale la primera. */
export function lineaDeMateria(materia, lineas) {
  const n = normal(materia), nombres = [];
  (lineas || []).forEach((l) => { if (nombres.indexOf(normal(l.materia)) === -1) nombres.push(normal(l.materia)); });
  const de = (nombre) => (lineas || []).filter((l) => normal(l.materia) === nombre)[0];
  if (nombres.indexOf(n) !== -1) return { linea: de(n), parecido: false };
  const objetivo = sinParentesis(materia);
  let cand = nombres.filter((x) => sinParentesis(de(x).materia) === objetivo);
  if (cand.length !== 1) cand = nombres.filter((x) => (n.length > x.length + 1 && n.substring(0, x.length + 1) === x + ' ') || (n.length > x.length + 1 && n.substring(n.length - x.length - 1) === ' ' + x));
  return cand.length === 1 ? { linea: de(cand[0]), parecido: true } : { linea: null, parecido: false };
}

/* ¿Cuenta como matriculada? Sin dato de situación, sí (está en su lista); si lo hay, MATR, CONV o APRO (celdaMatriculada_ de la app de hoy). */
export function matriculada(situacion) { const s = texto(situacion).toUpperCase(); return s === '' || s === 'MATR' || s === 'CONV' || s === 'APRO'; }

/* ¿El alumno es de diversificación? Solo en ESO: sí si en su matrícula tiene «Ámbito Científico-Tecnológico» matriculada (MATR, o sin dato de situación, como `matriculada`; no CONV ni APRO) (`esAmb` de `leerMatricula`, Codigo.gs de la app de hoy).
   El nombre se compara sin tildes, mayúsculas ni lo que va entre paréntesis. `materias`: las del Centro de datos ({ materia, situacion }); `cursoCentro`: el curso del alumno. */
export function diversificacionDe(materias, cursoCentro) {
  if (etapaDeOferta(cursoDeOferta(cursoCentro)) !== 'ESO') return false;
  return (Array.isArray(materias) ? materias : []).some((m) => {
    const nombre = m && typeof m === 'object' ? m.materia : m, sit = m && typeof m === 'object' ? texto(m.situacion).toUpperCase() : '';
    return sinParentesis(nombre) === 'ambito cientifico-tecnologico' && (sit === '' || sit === 'MATR');
  });
}

/* El curso de una materia por su nombre: «Economía (1º de Bachillerato (Humanid.y Ciencias Social))» → '1º BACH'; «Matemáticas (2º de E.S.O.)» → '2º'. Sin curso en el nombre, ''. */
export function cursoDeMateria(materia) {
  const t = texto(materia), m = /(\d)\s*º\s*de\s*(E\.?\s*S\.?\s*O\.?|Bachillerato)/i.exec(t);
  return m ? (/^b/i.test(m[2]) ? m[1] + 'º BACH' : m[1] + 'º') : '';
}
/* ¿La materia es de un curso anterior al del alumno? Mismo curso o posterior, o sin curso en el nombre: no. Un alumno de Bachillerato tiene anteriores en la ESO y en 1º; uno de ESO, solo en la ESO. */
export function esDeCursoAnterior(materia, cursoCentro) {
  const mc = cursoDeMateria(materia), ac = cursoDeOferta(cursoCentro);
  if (!mc || !ac) return false;
  const me = etapaDeOferta(mc), ae = etapaDeOferta(ac);
  if (me === ae) return parseInt(mc, 10) < parseInt(ac, 10);
  return me === 'ESO' && ae === 'BACH';
}
/* Lo que sale de una materia de un curso anterior: { materia, curso: '1º' o '1º BACH', abrev }. La abreviatura es la de la oferta de ese curso si se da y la encuentra; si no, el nombre sin lo que va entre paréntesis. */
export function anteriorDeMateria(materia, oferta) {
  const curso = cursoDeMateria(materia), r = curso && oferta && oferta[curso] ? lineaDeMateria(materia, oferta[curso]) : { linea: null };
  return { materia: texto(materia), curso, abrev: r.linea ? r.linea.abrev : texto(materia).split('(')[0].trim() };
}
/* Las materias de curso anterior de una matrícula (como las da el Centro de datos): las matriculadas y no aprobadas (MATR, CONV o sin dato). `oferta` es opcional. */
export function anterioresDeMatricula(materias, cursoCentro, oferta) {
  return (Array.isArray(materias) ? materias : []).filter((m) => {
    const nombre = m && typeof m === 'object' ? m.materia : m, sit = m && typeof m === 'object' ? texto(m.situacion).toUpperCase() : '';
    return texto(nombre) && matriculada(sit) && sit !== 'APRO' && esDeCursoAnterior(nombre, cursoCentro);
  }).map((m) => anteriorDeMateria(m && typeof m === 'object' ? m.materia : m, oferta));
}

/* Las materias que delatan la modalidad de Bachillerato (`DELATAN_CIENCIAS` y `DELATAN_HUMANIDADES` de Bachillerato.gs de la app de hoy). */
const DELATAN_CIENCIAS = ['Física y Química', 'Dibujo Técnico', 'Química', 'Física', 'Biología, Geología y Ciencias Ambientales', 'Biología', 'Tecnología e Ingeniería'].map(normal);
const DELATAN_HUMANIDADES = ['Latín', 'Griego', 'Historia del Arte', 'Literatura Universal', 'Economía', 'Geografía'].map(normal);
/* La modalidad que dicen las materias de un alumno de Bachillerato (`modalidadPorLasMaterias_`): 'ciencias', 'humanidades' o '' (empate o ninguna). El nombre se compara sin tildes ni lo que va entre paréntesis. */
export function modalidadDeMaterias(nombres) {
  let c = 0, h = 0;
  (Array.isArray(nombres) ? nombres : []).forEach((n) => { const t = sinParentesis(n); if (DELATAN_CIENCIAS.indexOf(t) !== -1) c++; if (DELATAN_HUMANIDADES.indexOf(t) !== -1) h++; });
  return c > h ? 'ciencias' : h > c ? 'humanidades' : '';
}
/* Lo que tiene un alumno de Bachillerato para la cuenta de la MATRÍCULA (reglas/matricula-bach.js): sus materias matriculadas (MATR, CONV o APRO; las de un curso anterior no cuentan) con el nombre de la oferta cuando se encuentra,
   `tiene` y `aprobada` por nombre normalizado, y su modalidad. Devuelve { curso, tiene: { materia normalizada: nombre }, aprobada: { materia normalizada: true }, modalidad }. */
export function perfilDeMatricula(materias, cursoCentro, oferta) {
  const curso = cursoDeOferta(cursoCentro), lineas = (oferta || {})[curso] || [], tiene = {}, aprobada = {}, nombres = [];
  (Array.isArray(materias) ? materias : []).forEach((m) => {
    const nombre = texto(m && typeof m === 'object' ? m.materia : m), sit = texto(m && typeof m === 'object' ? m.situacion : '').toUpperCase();
    if (!nombre || !matriculada(sit) || esDeCursoAnterior(nombre, cursoCentro)) return;
    const r = lineaDeMateria(nombre, lineas), clave = normal(r.linea ? r.linea.materia : nombre);
    tiene[clave] = r.linea ? r.linea.materia : nombre; if (sit === 'APRO') aprobada[clave] = true; nombres.push(nombre);
  });
  return { curso, tiene, aprobada, modalidad: modalidadDeMaterias(nombres) };
}

/* Las columnas de un alumno. `materias`: las de su ficha; `cursoCentro`: su curso; `oferta`: lineasDeOferta(). Devuelve { etapa, valores: { columna: [abreviaturas] }, sinOferta: [materia], parecidos: [«materia → oferta»], anteriores: [{ materia, curso, abrev }] }.
   Una materia de un curso anterior (por su nombre) no se coloca en ninguna columna ni da aviso: va aparte, en `anteriores` (las aprobadas, APRO, ni eso).
   En Bachillerato la materia aprobada de otros años (APRO) no se cursa este curso: no sale en ninguna columna. Una materia que no está en la oferta no se coloca en ninguna columna: se cuenta en `sinOferta`. */
export function columnasDeAlumno(materias, cursoCentro, oferta) {
  const curso = cursoDeOferta(cursoCentro), etapa = etapaDeOferta(curso), lineas = (oferta || {})[curso] || [];
  const valores = {}, sinOferta = [], parecidos = [], anteriores = [];
  (Array.isArray(materias) ? materias : []).forEach((m) => {
    const nombre = texto(m && typeof m === 'object' ? m.materia : m), sit = m && typeof m === 'object' ? m.situacion : '';
    if (!nombre || !matriculada(sit)) return;
    if (esDeCursoAnterior(nombre, cursoCentro)) { if (texto(sit).toUpperCase() !== 'APRO') anteriores.push(anteriorDeMateria(nombre, oferta)); return; }
    const r = lineaDeMateria(nombre, lineas);
    if (!r.linea) { sinOferta.push(nombre); return; }
    if (r.parecido) parecidos.push(nombre + ' → ' + r.linea.materia);
    if (etapa === 'BACH' && texto(sit).toUpperCase() === 'APRO') return;
    if (r.linea.columna) (valores[normal(r.linea.columna)] = valores[normal(r.linea.columna)] || []).push(r.linea.abrev);
  });
  return { etapa, curso, valores, sinOferta, parecidos, anteriores };
}

/* Lo que va en cada columna del informe, como texto. ESO: las abreviaturas de una columna van unidas con « / »; Bachillerato: REL/Atedu con « / » y MAT. MODALIDAD y OPTATIVAS con un espacio. */
export function textosDeColumnas(c) {
  const v = (k, sep) => (c.valores[normal(k)] || []).join(sep);
  const sep = c.etapa === 'BACH' ? ' ' : ' / ';
  return { opt: v('OPT', ' / '), fr: v('FR -> ALCT', ' / '), rel: v('REL/Atedu', ' / '), mat: v('MAT', sep), opc1: v('OPC1', sep), opc2: v('OPC2', sep), opc3: v('OPC3', sep), opc4: v('OPC4', sep), modalidad: v('MAT. MODALIDAD', sep), optativas: v('OPTATIVAS', sep) };
}

/* La modalidad de Bachillerato que dice un texto: «Solo ciencias» o «(… (Ciencias y Tecnología))» → 'ciencias'; «Solo humanidades» o «(… (Humanid.y Ciencias Social))» → 'humanidades'; si no dice ninguna, ''. */
const modalidadDeTexto = (t) => { const n = normal(t); return /humanid/.test(n) ? 'humanidades' : /ciencias/.test(n) ? 'ciencias' : ''; };
/* Las materias matriculadas de este curso (no de un curso anterior) que son de OTRA modalidad que la del alumno de Bachillerato: [{ materia, abrev }]. La modalidad de la materia es la de su línea de la oferta («Quién la cursa»: solo ciencias o solo humanidades)
   o, si no está en la oferta, la que lleva entre paréntesis en su nombre. Sin la modalidad del alumno (empate o ninguna), no se afirma nada: []. */
export function materiasDeOtraModalidad(materias, cursoCentro, oferta) {
  const curso = cursoDeOferta(cursoCentro);
  if (etapaDeOferta(curso) !== 'BACH') return [];
  const mod = perfilDeMatricula(materias, cursoCentro, oferta).modalidad, lineas = (oferta || {})[curso] || [];
  if (!mod) return [];
  const sal = [];
  (Array.isArray(materias) ? materias : []).forEach((m) => {
    const nombre = texto(m && typeof m === 'object' ? m.materia : m), sit = m && typeof m === 'object' ? m.situacion : '';
    if (!nombre || !matriculada(sit) || esDeCursoAnterior(nombre, cursoCentro)) return;
    const l = lineaDeMateria(nombre, lineas).linea, dice = (l && /^solo (ciencias|human)/.test(normal(l.quien)) ? modalidadDeTexto(l.quien) : '') || modalidadDeTexto((nombre.match(/\(.*\)/) || [''])[0]);
    if (dice && dice !== mod) sal.push({ materia: nombre, abrev: l ? l.abrev : nombre.split('(')[0].trim() });
  });
  return sal;
}
