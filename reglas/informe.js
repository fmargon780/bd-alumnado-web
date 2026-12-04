/* El informe por unidad: qué columnas lleva cada nivel, qué va en cada una, la leyenda, los anchos y la huella de cada unidad. Solo hace cuentas: recibe alumnos ya montados y devuelve unidades listas para dibujar.
   No importa nada ni sabe de pantallas, carpetas ni PDF. Copiada de InformesConstantes.gs, InformesBac.gs, InformesLogica.gs y NEAE.gs de la app de hoy, con la columna MATRÍCULA de Bachillerato (`cols.matricula`, reglas/matricula-bach.js).
   Un alumno (`a`): { ficha (reglas/ficha.js), cols (reglas/oferta.js: textosDeColumnas) }. La DIV sale de la matrícula (`ficha.diversificacion`, reglas/oferta.js). */
const normal = (v) => String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toLowerCase();
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());

export const ROTULOS = { 'alumno/a:': 'Alumno/a:', rep: 'REP', 'mat no sup.': 'SUSPENSAS DEL CURSO QUE REPITE', 'mat. pend.': 'PENDIENTES DE CURSOS ANTERIORES', 'mat. pend. 6º': 'PENDIENTES (6º Primaria)', pil: 'PIL', div: 'DIV', neae: 'NEAE',
  'medidas/recursos': 'MEDIDAS Y RECURSOS', matricula: 'MATRÍCULA', modalidad: 'MODALIDAD', optativas: 'OPTATIVAS', itinerario: 'ITINERARIO', opt: 'OPT', 'fr -> alct': 'EXENTO FR', 'rel/atedu': 'REL/At.' };
export const COLUMNAS_POR_NIVEL = {
  '1º': ['alumno/a:', 'rep', 'mat no sup.', 'pil', 'mat. pend. 6º', 'neae', 'medidas/recursos', 'opt', 'fr -> alct', 'rel/atedu'],
  '2º': ['alumno/a:', 'rep', 'mat no sup.', 'pil', 'mat. pend.', 'neae', 'medidas/recursos', 'opt', 'rel/atedu'],
  '3º': ['alumno/a:', 'rep', 'mat no sup.', 'pil', 'mat. pend.', 'div', 'neae', 'medidas/recursos', 'opt', 'rel/atedu'],
  '4º': ['alumno/a:', 'rep', 'mat no sup.', 'pil', 'mat. pend.', 'div', 'neae', 'medidas/recursos', 'itinerario', 'rel/atedu'],
  '1º BACH': ['alumno/a:', 'rep', 'matricula', 'neae', 'medidas/recursos', 'modalidad', 'optativas', 'rel/atedu'],
  '2º BACH': ['alumno/a:', 'rep', 'mat. pend.', 'matricula', 'neae', 'medidas/recursos', 'modalidad', 'optativas', 'rel/atedu']
};
const ANCHO_FOLIO = 707, ANCHO_NUMERACION = 26, ANCHO_DESCONOCIDA = 80;
const ANCHOS_MINIMOS = { 'alumno/a:': 130, rep: 26, 'mat no sup.': 90, 'mat. pend.': 85, 'mat. pend. 6º': 85, pil: 26, div: 26, neae: 55, 'medidas/recursos': 75, itinerario: 112, opt: 40, 'fr -> alct': 46, 'rel/atedu': 46, matricula: 80, modalidad: 95, optativas: 85 };
const ELASTICAS = ['mat no sup.', 'mat. pend.', 'mat. pend. 6º', 'alumno/a:', 'neae', 'medidas/recursos', 'matricula', 'modalidad', 'optativas'];
const EXPLICACIONES_COLUMNA = { 'mat no sup.': 'SUSPENSAS DEL CURSO QUE REPITE: materias que suspendió el curso que ahora repite; no las arrastra, las vuelve a cursar este año.', 'mat. pend.': 'PENDIENTES DE CURSOS ANTERIORES: materias de un curso anterior que este curso tiene que recuperar (las suspensas que arrastra y las de un curso anterior que tiene en su matrícula).', 'mat. pend. 6º': 'PENDIENTES: suspensas en 6º de Primaria.', div: 'DIV: diversificación.',
  matricula: 'MATRÍCULA: OK = completa; si no, lo que falta.', modalidad: 'MODALIDAD: materias de su modalidad.', optativas: 'OPTATIVAS: las que ha elegido.', 'rel/atedu': 'REL/At.: CAT y EVA, Religión; ATEDU, At. Educativa; PTEV, Proy. Transv. Ed. en Valores.' };
export const EXPLICACION_SIGLAS = { NEE: 'n. educativas especiales', DIA: 'dificultades de aprendizaje', AACC: 'altas capacidades', COM: 'compensación educativa', TDAH: 'déficit de atención', TEL: 'trastorno del lenguaje',
  ACS: 'adaptación significativa', ACI: 'adaptación individualizada', ACAI: 'adapt. altas capacidades', AAC: 'adaptación de acceso', PE: 'programa específico', PRA: 'refuerzo del aprendizaje', PP: 'profundización',
  ATE: 'atención por incorporación tardía', RLC: 'refuerzo de Lengua', PT: 'pedagogía terapéutica', AL: 'audición y lenguaje', ATAL: 'adaptación lingüística', COMP: 'profesorado de compensación',
  PTIS: 'monitor de ed. especial', ONCE: 'apoyo a ciegos', ILSE: 'intérprete de signos' };
const CON_SIGLAS = ['neae', 'medidas/recursos'];

/* La etapa de un curso del Centro de datos («2º», «1º de E.S.O.», «2º ESO», «1º Bachillerato»): 'ESO', 'BACH' o '' (aula específica y lo demás no llevan informe). */
export function etapaDeCurso(curso) { const t = texto(curso); return /^[1-4]\s*º?\s*(de\s+)?(E\.?\s*S\.?\s*O\.?\b|$)/i.test(t) ? 'ESO' : /^[12]\s*º?\s*(de\s+)?(BACH|Bachillerato)/i.test(t) ? 'BACH' : ''; }
/* El nivel de un curso o de una unidad: «3º ESO B» → «3º»; «1º BACH A» → «1º BACH». */
export function nivelDeGrupo(grupo) { const t = texto(grupo), m = /^([12])\s*º?\s*(de\s+)?(BACH|Bachillerato)\b/i.exec(t); return m ? m[1] + 'º BACH' : t.substring(0, 2); }
/* El nombre del PDF de una unidad: «<unidad>.pdf», sin lo que un nombre de fichero no admite. */
export const nombreDePdf = (unidad) => texto(unidad).replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ') + '.pdf';

/* El valor de una columna para un alumno (como `valorInforme` de la app de hoy). */
export function valorDeColumna(clave, a) {
  const f = a.ficha, c = a.cols || {}, t = f.trayectoria || {};
  switch (clave) {
    case 'alumno/a:': return f.nombre;
    case 'rep': return texto(t.repiteActual).toUpperCase() === 'SÍ' ? 'SÍ' : '';
    case 'mat no sup.': return texto(f.notas && f.notas.noSuperadas);
    case 'mat. pend.': case 'mat. pend. 6º': return texto(f.notas && f.notas.pendientes && f.notas.pendientes.texto);
    case 'pil': return texto(t.pil).toUpperCase() === 'SÍ' ? 'SÍ' : '';   // solo los sí comprobados van al papel
    case 'div': return f.diversificacion === true ? 'SÍ' : '';
    case 'neae': return texto(f.neae && f.neae.necesidades);
    case 'medidas/recursos': return texto(f.neae && f.neae.medidas);
    case 'itinerario': return [c.mat, c.opc1, c.opc2, c.opc3, c.opc4].map(texto).filter(Boolean).join(' ');
    case 'opt': return texto(c.opt);
    case 'fr -> alct': return texto(c.fr).toUpperCase() === 'ALCT' ? 'SÍ' : '';
    case 'rel/atedu': return texto(c.rel);
    case 'matricula': return texto(c.matricula);
    case 'modalidad': return texto(c.modalidad);
    case 'optativas': return texto(c.optativas);
    default: return '';
  }
}

/* Reparte el sitio que sobra entre las columnas largas. Devuelve { anchos: [por columna], suma }. */
export function anchosDe(claves) {
  const an = claves.map((k) => (ANCHOS_MINIMOS[k] === undefined ? ANCHO_DESCONOCIDA : ANCHOS_MINIMOS[k]));
  let suma = ANCHO_NUMERACION + an.reduce((s, x) => s + x, 0);
  const el = claves.map((k, i) => i).filter((i) => ELASTICAS.indexOf(claves[i]) !== -1), sobra = ANCHO_FOLIO - suma;
  if (sobra > 0 && el.length) { const cada = Math.floor(sobra / el.length); el.forEach((i) => { an[i] += cada; }); suma += cada * el.length; }
  return { anchos: an, suma };
}

/* Las siglas (2 a 5 letras en mayúsculas) que salen en NEAE y MEDIDAS Y RECURSOS, de más a menos frecuente. `claves`: las del nivel; `filas`: las filas (con la numeración delante). */
export function siglasDe(filas, claves) {
  const cols = claves.map((k, i) => (CON_SIGLAS.indexOf(k) !== -1 ? i + 1 : -1)).filter((i) => i > 0), cuenta = {};
  filas.forEach((f) => cols.forEach((c) => String(f[c] === null || f[c] === undefined ? '' : f[c]).split(/[^A-ZÁÉÍÓÚÑÜ]+/).forEach((s) => { if (s.length >= 2 && s.length <= 5) cuenta[s] = (cuenta[s] || 0) + 1; })));
  return Object.keys(cuenta).sort((a, b) => (cuenta[b] !== cuenta[a] ? cuenta[b] - cuenta[a] : a < b ? -1 : 1));
}

/* Un resumen corto y fijo de un texto (cyrb53): sirve de huella; no es secreto. */
export function huellaDe(t) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/* Las unidades de una etapa. `alumnos`: [{ ficha, cols, sinOferta: [materia], matriculaSinReparto }] solo de esa etapa y matriculados; `opciones.reparto`: cómo está el reparto de Jefatura. Cada unidad: { unidad, nivel, n, claves, rotulos, anchos, anchoNumeracion, filas, ids, leyenda: { definitivo, siglas },
   huellaDatos, huellaIds }. Los alumnos van por orden de nombre. Devuelve { unidades, sinUnidad (cuántos alumnos no tienen unidad), avisos: [{ clave, texto, detalle }] }. */
export function unidadesDe(alumnos, etapa, opciones) {
  const por = {}, avisos = {}, sinOfertaPor = {}, sinReparto = [];
  let sinUnidad = 0;
  alumnos.forEach((a) => {
    const u = texto(a.ficha.basicos && a.ficha.basicos.unidad).replace(/\s+/g, ' ');
    if (a.matriculaSinReparto) sinReparto.push(a);
    (a.sinOferta || []).forEach((m) => { const k = 'materia|' + normal(a.ficha.curso) + '|' + normal(m); (sinOfertaPor[k] = sinOfertaPor[k] || { curso: a.ficha.curso, materia: m, n: 0 }).n++; });
    if (!u) { sinUnidad++; return; }
    (por[u] = por[u] || []).push(a);
  });
  Object.keys(sinOfertaPor).forEach((k) => { const x = sinOfertaPor[k]; avisos[k] = { clave: k, texto: 'Materia fuera de la oferta: ' + x.materia, detalle: x.curso + ': ' + x.n + (x.n === 1 ? ' alumno la tiene' : ' alumnos la tienen') + ' y no está en OFERTA.json; no sale en ninguna columna.' }; });
  if (sinUnidad) avisos['sin-unidad|' + etapa] = { clave: 'sin-unidad|' + etapa + '|' + sinUnidad, texto: 'Alumnado sin unidad en Séneca', detalle: sinUnidad + (sinUnidad === 1 ? ' alumno no sale' : ' alumnos no salen') + ' en ningún informe.' };
  if (etapa === 'BACH') {   // la columna MATRÍCULA: sin el reparto de Jefatura solo se cuenta con la oferta (`opciones.reparto`: 'ok' | 'sin-fichero' | 'otro-curso' | 'error')
    const rep = (opciones && opciones.reparto) || 'ok', MOTIVOS = { 'sin-fichero': 'Falta REPARTO-JEFATURA-BACH.json en la carpeta de la app', 'otro-curso': 'REPARTO-JEFATURA-BACH.json es de otro curso escolar y no se usa', error: 'No he podido leer REPARTO-JEFATURA-BACH.json' };
    if (rep !== 'ok' && alumnos.length) avisos['reparto|BACH|' + rep] = { clave: 'reparto|BACH|' + rep, texto: 'Matrícula de Bachillerato sin el reparto de Jefatura', detalle: (MOTIVOS[rep] || MOTIVOS.error) + ': la columna MATRÍCULA se calcula solo con la oferta.' };
    else if (sinReparto.length) avisos['reparto|BACH|' + sinReparto.length] = { clave: 'reparto|BACH|' + sinReparto.length, texto: 'Alumnado de Bachillerato que no está en el reparto de Jefatura', detalle: sinReparto.length + (sinReparto.length === 1 ? ' alumno no está' : ' alumnos no están') + ' en REPARTO-JEFATURA-BACH.json: su MATRÍCULA solo se ha comprobado contando y no puede salir «OK».' };
  }
  const sinExplicar = {};
  const unidades = Object.keys(por).sort().map((unidad) => {
    const lista = por[unidad].slice().sort((a, b) => { const x = normal(a.ficha.nombre), y = normal(b.ficha.nombre); return x < y ? -1 : x > y ? 1 : 0; });
    const nivel = nivelDeGrupo(unidad), claves = (COLUMNAS_POR_NIVEL[nivel] || COLUMNAS_POR_NIVEL['2º']).slice();
    const filas = lista.map((a, i) => [i + 1].concat(claves.map((k) => valorDeColumna(k, a))));
    const siglas = siglasDe(filas, claves), trozos = [];
    siglas.forEach((s) => { if (EXPLICACION_SIGLAS[s]) trozos.push(s + ': ' + EXPLICACION_SIGLAS[s] + '.'); else sinExplicar[s] = true; });
    const fijo = []; claves.forEach((k) => { const t = EXPLICACIONES_COLUMNA[k]; if (t && fijo.indexOf(t) === -1) fijo.push(t); });
    const W = anchosDe(claves), rotulos = claves.map((k) => ROTULOS[k] || k), ids = lista.map((a) => String(a.ficha.id)).sort();
    const leyenda = { definitivo: fijo.join('  '), siglas: trozos };
    return { unidad, nivel, n: lista.length, claves, rotulos, anchos: W.anchos, anchoNumeracion: ANCHO_NUMERACION, filas, ids, leyenda,
      huellaDatos: huellaDe(JSON.stringify([rotulos, filas, W.anchos, leyenda])), huellaIds: huellaDe(ids.join(',')) };
  });
  const s = Object.keys(sinExplicar).sort();
  if (s.length) avisos['siglas|' + etapa] = { clave: 'siglas|' + etapa + '|' + s.join(','), texto: 'Siglas sin explicar en la leyenda', detalle: s.join(', ') + ' salen en los informes y no tienen explicación.' };
  return { unidades, sinUnidad, avisos: Object.keys(avisos).sort().map((k) => avisos[k]) };
}
