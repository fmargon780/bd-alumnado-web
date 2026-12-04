/* Las notas académicas de la ficha: las materias pendientes y las materias no superadas del curso pasado. Solo hacen cuentas: reciben lo que da el Centro de datos de un alumno.
   Copiadas de ComponerAlumnado.gs (pendientes y MAT NO SUP.) de la app de hoy. Lo que no se sabe es '?'; lo que no se aplica es '' (vacío). */
const SIN_DATO = '?';

const numero = (v) => { const t = String(v === null || v === undefined ? '' : v).trim().replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };
const textoDe = (p) => (p && typeof p === 'object' ? (p.curso ? (p.materia || '') + ' ' + p.curso : (p.materia || p.nombre || '')) : String(p === null || p === undefined ? '' : p).trim());
const lista = (v) => (Array.isArray(v) ? v : (v === null || v === undefined || String(v).trim() === '' ? [] : String(v).split(/[;,]\s*/))).map(textoDe).filter(Boolean);

/* Las pendientes que da el Centro de datos, sin la cuenta que lleva delante («5: LCL 1º, ING 1º»): la cuenta se pone aquí una sola vez. */
const delCentro = (d) => lista(d.pendientes).map((t) => t.replace(/^\d+\s*:\s*/, '')).filter(Boolean);
/* Las materias de un curso anterior de la matrícula que no venían ya como pendientes, ya escritas («MAT 1º»). */
function extraDeMatricula(pend, anteriores) {
  const clave = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const mostrar = (a) => a.abrev + ' ' + a.curso.replace(' BACH', '');
  const extra = (anteriores || []).filter((a) => !pend.some((p) => clave(p) === clave(mostrar(a)) || clave(p) === clave(a.materia) || clave(p) === clave(a.materia.split('(')[0] + ' ' + a.curso.replace(' BACH', '')))).map(mostrar);
  return extra.filter((t, i) => extra.indexOf(t) === i);
}
/* Cuántas pendientes de un alumno vienen solo de su matrícula (lo usa «Comparar» para decir por qué la app de hoy cuenta menos). */
export const cuantasDeMatricula = (d, anteriores) => extraDeMatricula(delCentro(d), anteriores).length;

/* Las materias pendientes: { n, texto }. `d`: datos del alumno del Centro de datos; `nivel`: { etapa, n }; `repite`: 'SÍ' | 'NO' | ''; `anteriores`: las materias de un curso anterior de su matrícula
   ([{ materia, curso, abrev }], de reglas/oferta.js), que se suman si no venían ya como pendientes (mismo nombre y curso, sin tildes ni mayúsculas).
   En 2º, 3º y 4º de ESO y en Bachillerato, lo que da el Centro de datos (vacío = no debe nada). En 1º se añaden las de 6º de Primaria del expediente; sin expediente y sin ninguna, '?' (no se sabe). */
export function pendientesDe(d, nivel, repite, anteriores) {
  let pend = delCentro(d);
  pend = pend.concat(extraDeMatricula(pend, anteriores));
  if (nivel.etapa === 'eso' && nivel.n === '1º') {
    if (d.primariaExpediente === true && d.primariaAnoSexto) pend = pend.concat(lista(d.primariaPendientes));
    else if (!pend.length && repite !== 'SÍ') return { n: 0, texto: SIN_DATO };
  }
  return { n: pend.length, texto: pend.length ? pend.length + ': ' + pend.join(', ') : '' };
}

/* Las materias suspensas de un curso a partir de filas { materia, nota }: las de nota menor que 5 (las que no son número no cuentan). */
function suspensas(filas) {
  return (filas || []).filter((f) => { const n = numero(f && f.nota); return n !== null && n < 5; }).map((f) => String(f.materia).trim());
}

/* «Materias no superadas» del curso pasado de quien repite este curso: «5 de 2º: FYQ, GEH, LCL». Salen del cuaderno de notas de Jefatura; si no está en él, del expediente de Secundaria;
   si tampoco, '?' y el aviso «Repetidor sin notas del curso pasado». Quien no repite, '' (nada). `anoCurso`: 2026 para el curso 26-27 (el curso pasado empezó en 2025).
   Devuelve { texto, aviso } (el aviso es null o { aviso, detalle }). */
export function noSuperadasDe(d, nivel, repite, anoCurso) {
  if (nivel.etapa !== 'eso' || repite !== 'SÍ') return { texto: '', aviso: null };
  let lis = null;
  if (d.enCuadernoAnterior === true && Array.isArray(d.notasAnteriorCuaderno)) lis = suspensas(d.notasAnteriorCuaderno);
  else if (d.secundariaExpediente === true && Array.isArray(d.secundariaNotas)) {
    const delAno = d.secundariaNotas.filter((f) => parseInt(f.ano, 10) === anoCurso - 1 && !String(f.de || '').trim());
    if (delAno.length) lis = suspensas(delAno);
  }
  if (lis) return { texto: lis.length ? lis.length + ' de ' + nivel.n + ': ' + lis.join(', ') : '', aviso: null };
  return { texto: SIN_DATO, aviso: { aviso: 'Repetidor sin notas del curso pasado', detalle: 'No aparece en el cuaderno de notas de su curso ni tiene expediente de Secundaria. En la ficha sale «sin dato» en vez de quedarse en blanco.' } };
}
