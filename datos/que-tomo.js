/* Qué hace la app con cada cosa que ofrece el Centro de datos. Es la única lista: la página «Qué tomo del Centro de datos» la enseña y docs/CONTRATO.md («Qué elige esta app de cada clave») la cita.
   Hay una entrada por cada `clave` de `listados` del índice y por cada `conjunto` de `hechos`. uso: 'lo-uso' | 'lo-usare' (con `tarea`) | 'no' (con `motivo`). Todo en llano. */
const NO_YA_EN_LA_FICHA = 'ya llega dentro de la ficha del alumno';
const NO_OTRAS_APPS = 'es de otras aplicaciones';
const no = (nombre, motivo) => ({ nombre, uso: 'no', motivo });
const usare = (nombre, tarea) => ({ nombre, uso: 'lo-usare', tarea });
const uso = (nombre) => ({ nombre, uso: 'lo-uso' });

export const LISTADOS = {
  'alumnado': no('Alumnado (el listado de Séneca)', NO_YA_EN_LA_FICHA),
  'matricula': no('Matrícula', NO_YA_EN_LA_FICHA),
  'censo-neae': no('Censo NEAE', NO_YA_EN_LA_FICHA),
  'expediente-primaria': no('Expedientes de Primaria', NO_YA_EN_LA_FICHA),
  'expediente-secundaria': no('Expedientes de Secundaria', NO_YA_EN_LA_FICHA),
  'cuaderno-notas': no('Cuaderno de notas', NO_YA_EN_LA_FICHA),
  'admision': usare('Solicitudes de admisión', 'Admisión'),
  'admision-extraordinaria': usare('Solicitudes de admisión extraordinaria', 'Lista de espera y admisión extraordinaria'),
  'resolucion-admision': usare('Resolución de admisión', 'Admisión'),
  'sobres-matricula': usare('Sobres de matrícula', 'Matrícula y agrupamiento'),
  'matricula-provisional': usare('Matrícula provisional', 'Matrícula y agrupamiento'),
  'planificacion': usare('Planificación de matrículas', 'Matrícula y agrupamiento'),
  'tutorias': uso('Función tutorial'),
  'personal': no('Personal del centro', 'solo se usa para saber quién entra'),
  'libros': no('Libros de texto', NO_OTRAS_APPS), 'ausencias': no('Ausencias', NO_OTRAS_APPS), 'solicitudes-licencias': no('Solicitudes de licencias y permisos', NO_OTRAS_APPS),
  'fichajes': no('Fichajes', NO_OTRAS_APPS), 'horario-profesorado': no('Horario del profesorado', NO_OTRAS_APPS), 'materias-profesorado': no('Materias, profesorado y unidades', NO_OTRAS_APPS),
  'consejo-escolar': no('Consejo Escolar', NO_OTRAS_APPS), 'registro-entrada': no('Registro de entrada', NO_OTRAS_APPS), 'registro-salida': no('Registro de salida', NO_OTRAS_APPS),
  'alumnado-bd': uso('Alumnado completo (solo para comparar las cifras con la app de hoy)'), 'alumnado-bd-de-bd': no('Alumnado completo de la app de hoy', 'la app nueva no se alimenta de la de hoy'),
  'entrega': no('Entregas de las aplicaciones', NO_OTRAS_APPS)
};

export const CONJUNTOS = {
  'alumnado': uso('Alumnado (la ficha de cada alumno: actuales, antiguos y la situación familiar reservada)'),
  'personal': no('Personal (ficha de cada persona)', 'solo se usa para saber quién entra'),
  'tutorias': uso('Tutorías por grupo'),
  'libros': no('Libros de texto', NO_OTRAS_APPS), 'ausencias': no('Ausencias', NO_OTRAS_APPS), 'solicitudes-licencias': no('Solicitudes de licencias', NO_OTRAS_APPS),
  'fichajes': no('Fichajes', NO_OTRAS_APPS), 'consejo-escolar': no('Consejo Escolar', NO_OTRAS_APPS), 'profesorado-grupos': no('Profesorado de cada grupo', NO_OTRAS_APPS),
  'profesorado-alumnos': no('Profesorado de cada alumno', NO_OTRAS_APPS), 'horario-profesorado': no('Horario del profesorado', NO_OTRAS_APPS), 'empresas': no('Empresas', NO_OTRAS_APPS),
  'administraciones': no('Administraciones', NO_OTRAS_APPS), 'cargos': no('Cargos del centro', NO_OTRAS_APPS), 'contactos': no('Contactos del profesorado', NO_OTRAS_APPS),
  'correcciones': no('Correcciones de las aplicaciones', NO_OTRAS_APPS)
};

export function textoDeUso(e) {
  if (e.uso === 'lo-uso') return 'Lo uso';
  if (e.uso === 'lo-usare') return 'Lo usaré en ' + e.tarea;
  return 'No lo uso: ' + e.motivo;
}

/* Las filas de la página: una por cada clave de `listados` y cada conjunto de `hechos` del índice, con lo último que hay (la fecha más reciente) y lo que hace la app.
   Lo que el índice trae y no está en la lista sale primero, como «Nuevo, sin decidir». Devuelve { filas, nuevos }. */
export function filasDeQueTomo(indice) {
  const ultimas = (lista, campo, clave) => lista.reduce(function (m, e) { const f = e[campo] || ''; return !m || f > m ? f : m; }, '');
  const filas = [];
  const unicos = (lista, campo) => lista.map((e) => e[campo]).filter((v, i, a) => v && a.indexOf(v) === i);
  unicos(indice.listados || [], 'clave').forEach(function (clave) {
    const entradas = (indice.listados || []).filter((e) => e.clave === clave);
    const e = LISTADOS[clave];
    filas.push({ tipo: 'listado', clave: clave, nombre: e ? e.nombre : (entradas[0].titulo || clave), ultimo: ultimas(entradas, 'subido'), nuevo: !e, uso: e ? textoDeUso(e) : 'Nuevo, sin decidir' });
  });
  unicos(indice.hechos || [], 'conjunto').forEach(function (conjunto) {
    const partes = (indice.hechos || []).filter((e) => e.conjunto === conjunto);
    const e = CONJUNTOS[conjunto];
    filas.push({ tipo: 'conjunto', clave: conjunto, nombre: e ? e.nombre : conjunto, ultimo: ultimas(partes, 'hecho'), nuevo: !e, uso: e ? textoDeUso(e) : 'Nuevo, sin decidir' });
  });
  const nuevos = filas.filter((f) => f.nuevo);
  return { filas: nuevos.concat(filas.filter((f) => !f.nuevo)), nuevos: nuevos.length };
}
