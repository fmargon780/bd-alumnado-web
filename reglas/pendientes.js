/* Las materias pendientes de cursos anteriores: quién lleva documentos de pendientes, de qué materias y de qué curso, y cómo se reparten en unidades y páginas. Solo hace cuentas: recibe alumnos ya
   preparados y devuelve unidades. No importa nada ni sabe de pantallas, carpetas ni PDF. Copiada de BaseDatos.gs, Pendientes.gs, PendientesHtml.gs y InformesAlumnoRegla.gs de la app de hoy.
   Un alumno (`a`): { nombre («Apellidos, Nombre»), unidad, curso («2º», «3º», «4º» o «2º BACH»), pendientes (texto de la ficha: «2: MAT 2º, LCL 2º»), sexo (como lo trae el Centro de datos), tutoresLegales }. */
const normal = (v) => String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toLowerCase();
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());

export const ABREVIATURAS = { 'Biología y Geología': 'BYG', 'Educación Física': 'EFI', 'Educación Plástica, Visual y Audiovisual': 'EPV', 'Geografía e Historia': 'GEH', 'Lengua Castellana y Literatura': 'LCL', 'Matemáticas': 'MAT',
  'Música': 'MUS', 'Inglés': 'ING', 'Francés (Segundo Idioma)': 'FRA2', 'Área Lingüística de carácter transversal': 'ALCT', 'Computación y Robótica': 'CYR', 'Oratoria y Debate': 'OYD', 'Music, theatre and games for English': 'MTGE',
  'Atención Educativa': 'ATEDU', 'Religión Católica': 'REL', 'Religión Evangélica': 'REV', 'Física y Química': 'FYQ', 'Tecnología y Digitalización': 'TYD', 'Educación en Valores Cívicos y Éticos': 'VCE',
  'Proyecto de Educación Plástica y Audiovisual': 'PEPA', 'Ámbito Científico-Tecnológico': 'ACT', 'Ámbito Lingüístico y Social': 'ALS', 'Laboratorio de Física y Química': 'LFQ', 'Cultura Clásica': 'CC', 'Matemáticas A': 'MAA',
  'Matemáticas B': 'MAB', 'Dibujo Técnico': 'DBT', 'Digitalización': 'DIG', 'Economía y Emprendimiento': 'ECE', 'Expresión Artística': 'EAR', 'Formación y Orientación Personal y Profesional': 'FOP', 'Latín': 'LAT',
  'Nutrición, Salud y Deporte': 'NSD', 'Prácticas Biológicas': 'PB', 'Tecnología': 'TEC' };
export const ABREVIATURAS_BAC = { 'Filosofía': 'FIL', 'Historia de España': 'HES', 'Historia de la Filosofía': 'HFI', 'Matemáticas Aplicadas a las Ciencias Sociales': 'MCS', 'Biología, Geología y Ciencias Ambientales': 'BGCA',
  'Biología': 'BIO', 'Física': 'FIS', 'Química': 'QUI', 'Tecnología e Ingeniería': 'TEI', 'Anatomía Aplicada': 'ANA', 'Antropología y Sociología': 'ANT', 'Creación Digital y Pensamiento Computacional': 'CDPC',
  'Patrimonio Cultural y Artístico de Andalucía': 'PCA', 'Fisiología Humana': 'FIH', 'Iniciación al Comentario de Texto': 'ICT', 'Olimpismo': 'OLI', 'Tecnologías de la Información y la Comunicación': 'TIC',
  'Cultura Emprendedora y Empresarial': 'CEE', 'Educación para la Convivencia Democrática': 'ECD', 'Proyectos Transversales de Educación en Valores': 'PTEV', 'Economía': 'ECO', 'Historia del Mundo Contemporáneo': 'HMC',
  'Literatura Universal': 'LUN', 'Griego': 'GRI', 'Actividad Física, Salud y Sociedad': 'AFSS', 'Programación y Computación': 'PRC', 'Psicología': 'PSI', 'Estadística': 'EST', 'Empresa y Diseño de Modelos de Negocio': 'EDMN',
  'Geografía': 'GEO', 'Historia del Arte': 'HAR', 'Finanzas y Economía': 'FYE', 'Electrotecnia': 'ELE', 'Introducción a las Ciencias de la Salud': 'ICS', 'Imagen y Sonido': 'IMS', 'Ciencias de la Tierra y del Medio Ambiente': 'CTMA',
  'Geología y Ciencias Ambientales': 'GEOA', 'Fundamentos de Administración y Gestión': 'FAG', 'Mitología Clásica': 'MIC' };
const inverso = (m) => { const r = {}; Object.keys(m).forEach((k) => { r[m[k]] = k; }); return r; };
const LARGAS = inverso(ABREVIATURAS), LARGAS_BAC = inverso(ABREVIATURAS_BAC);

/* El nombre largo de una sigla; sin nombre largo, la sigla. En Bachillerato mira primero las de Bachillerato. */
export const nombreLargo = (sigla, bach) => (bach ? LARGAS_BAC[sigla] || LARGAS[sigla] || sigla : LARGAS[sigla] || sigla);

/* «2: MAT 2º, LCL 2º» → [{ materia: 'Matemáticas', curso: '2º ESO' }, …]. Sin curso, sale sin él: no se inventa. «?» y vacío: ninguna. */
export function partirPendientes(t, bach) {
  const s = texto(t);
  if (!s || s === '?') return [];
  return s.replace(/^\d+\s*:\s*/, '').split(/\s*,\s*/).filter(String).map((trozo) => {
    const m = trozo.match(/^(.*?)\s+([1-4])º$/), sigla = m ? m[1] : trozo;
    return { materia: nombreLargo(sigla, bach), curso: m ? m[2] + (bach ? 'º Bachillerato' : 'º ESO') : '' };
  });
}
export const textoDePendiente = (p) => (p.curso ? p.materia + ' (' + p.curso + ')' : p.materia);

/* La etapa de un curso de la lista (2º, 3º, 4º de ESO → 'ESO'; 2º de Bachillerato → 'BACH'); '' si ese curso no lleva pendientes. */
export const etapaDePendientes = (curso) => { const t = texto(curso); return ['2º', '3º', '4º'].indexOf(t) !== -1 ? 'ESO' : t === '2º BACH' ? 'BACH' : ''; };
/* La marca {CURSO}: «2º» también para 2º de Bachillerato. */
export const cursoTexto = (curso) => texto(curso).replace(/\s*BACH$/i, '');
/* «García López, Ana» → «Ana García López». */
export function nombreNatural(nombre) { const t = texto(nombre), i = t.indexOf(','); return i === -1 ? t : (t.slice(i + 1).trim() + ' ' + t.slice(0, i).trim()).replace(/\s+/g, ' ').trim(); }
/* 'm' | 'f' | '' a partir de lo que trae el Centro de datos en el sexo. */
export function generoDeSexo(v) {
  const t = normal(v);
  if (!t) return '';
  if (t === 'h' || t === 'v' || /^(hombre|varon|masc)/.test(t)) return 'm';
  if (t === 'm' || t === 'f' || /^(mujer|fem)/.test(t)) return 'f';
  return '';
}
/* Los nombres de los tutores legales, separados por « / » (sin custodia ni nada más). `tutores`: la lista de la ficha del Centro de datos. */
export const tutoresLegalesDe = (tutores) => (Array.isArray(tutores) ? tutores : []).map((t) => [t.nombre, t.apellido1, t.apellido2].map(texto).filter(Boolean).join(' ')).filter(Boolean).join(' / ');

const comparar = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' });
/* Un alumno que viene dos veces (misma clave: nombre, curso y unidad) sale una sola vez: la primera fila, con las materias de la segunda que no estén ya. */
export function juntarRepetidos(alumnos) {
  const salida = [], por = {};
  alumnos.forEach((a) => {
    const k = normal(a.nombre) + '|' + texto(a.curso) + '|' + normal(a.unidad), antes = por[k];
    if (!antes) { const c = Object.assign({}, a, { pendientes: a.pendientes.slice() }); por[k] = c; salida.push(c); return; }
    a.pendientes.forEach((p) => { if (!antes.pendientes.some((q) => q.materia === p.materia && q.curso === p.curso)) antes.pendientes.push(p); });
  });
  return salida;
}

/* Todas las unidades de 2º, 3º y 4º de ESO y de 2º de Bachillerato (tengan o no pendientes), cada una con su etapa, su tutor y su alumnado con pendientes por orden de nombre; primero las de ESO.
   `alumnos`: [{ nombre, unidad, curso, sexo, tutoresLegales, pendientes: [{ materia, curso }] }]; `tutorDe(unidad)`: { nombre, trato } o null. Devuelve { unidades: [{ unidad, curso, etapa, tutor, trato, alumnos }] }. */
export function datosDePendientes(alumnos, tutorDe) {
  const por = {};
  juntarRepetidos(alumnos.filter((a) => texto(a.unidad))).forEach((a) => {
    const etapa = etapaDePendientes(a.curso);
    if (!etapa) return;
    const t = (tutorDe && tutorDe(a.unidad)) || {}, u = (por[a.unidad] = por[a.unidad] || { unidad: a.unidad, curso: a.curso, etapa, tutor: t.nombre || '', trato: t.trato || '', alumnos: [] });
    if (a.pendientes.length) u.alumnos.push(a);
  });
  const unidades = Object.keys(por).sort((x, y) => ((por[x].etapa === 'BACH' ? 1 : 0) - (por[y].etapa === 'BACH' ? 1 : 0)) || comparar(x, y)).map((k) => { por[k].alumnos.sort((x, y) => comparar(x.nombre, y.nombre)); return por[k]; });
  return { unidades };
}
export const unidadesDeEtapa = (D, etapa) => D.unidades.filter((u) => u.etapa === etapa);
/* Las unidades de ESO con alguien con pendientes: las que llevan hoja de «enterado» y de seguimiento. */
export const unidadesConHojas = (D) => D.unidades.filter((u) => u.etapa === 'ESO' && u.alumnos.length);
/* Cuántas unidades de pendientes (de ESO y de Bachillerato) no tienen tutor/a. */
export const unidadesSinTutor = (D) => D.unidades.filter((u) => !u.tutor).length;

const ALTO_FILAS_PAGINA = 430;
/* Reparte los alumnos de una unidad en páginas: una línea por materia, más el borde y el aire de la celda. Una unidad sin nadie sale con una página vacía. */
export function paginarAlumnos(alumnos) {
  const paginas = []; let actual = [], usado = 0;
  alumnos.forEach((a) => {
    const alto = Math.max(1, a.pendientes.length) * 12 + 8;
    if (actual.length && usado + alto > ALTO_FILAS_PAGINA) { paginas.push(actual); actual = []; usado = 0; }
    actual.push(a); usado += alto;
  });
  if (actual.length || !paginas.length) paginas.push(actual);
  return paginas;
}

/* Los nombres de los PDF de hoy: «RELACIÓN DE PENDIENTES ESO 26-27.pdf», «ENTERADO PENDIENTES 2º ESO A 26-27.pdf», «SEGUIMIENTO PENDIENTES 2º ESO A 26-27.pdf». */
export const nombrePdfRelacion = (etapa, curso) => 'RELACIÓN DE PENDIENTES ' + (etapa === 'BACH' ? 'BACHILLERATO' : 'ESO') + ' ' + curso + '.pdf';
export const nombrePdfHoja = (tipo, unidad, curso) => (tipo === 'seguimiento' ? 'SEGUIMIENTO PENDIENTES ' : 'ENTERADO PENDIENTES ') + texto(unidad).replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ') + ' ' + curso + '.pdf';
