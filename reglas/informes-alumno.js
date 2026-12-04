/* Los informes que se pueden sacar de UN alumno desde su ficha (recuadro «Informes»): la lista y a quién le corresponde cada uno. Solo hace cuentas; cómo se dibuja cada informe no va aquí. Cada entrada es
   { clave, nombre, corresponde({ curso, nPendientes }) }. Las hojas de «enterado» y de seguimiento mensual son de 2º, 3º y 4º de ESO con materias pendientes (como las de «Documentos»). No importa nada. */
const ESO_2_A_4 = /^\s*[234]\s*º?\s*(de\s+)?(E\.?\s*S\.?\s*O\.?\b|$)/i;
const conPendientes = (a) => ESO_2_A_4.test(String((a && a.curso) || '')) && Number(a.nPendientes) > 0;
export const INFORMES_DE_ALUMNO = [
  { clave: 'enterado', nombre: 'Hoja de «enterado» de pendientes', corresponde: conPendientes },
  { clave: 'seguimiento', nombre: 'Hoja de seguimiento mensual de pendientes', corresponde: conPendientes }];

/* Los informes que corresponden a un alumno (`a`: { curso, nPendientes }). */
export function informesDeAlumno(a, lista) { return (lista || INFORMES_DE_ALUMNO).filter((i) => i.corresponde(a)); }
