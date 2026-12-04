/* El listado de alumnado: los once filtros de hoy (JsAlumnado.html y AlumnadoLigero.gs de la app de hoy), las etiquetas de cada fila, la unidad y el orden. Solo hace cuentas: recibe fichas ya montadas
   (reglas/ficha.js) y las marcas de Jefatura y devuelve filas. No importa nada ni sabe de pantallas ni de carpetas. Cada alumno sale una sola vez. */

/* Los once filtros, con su texto y en el orden de hoy. `apagado`: por qué un filtro no se puede usar todavía (la pantalla lo dice) o '' si se puede. */
export const BANDERAS = [
  ['rep', 'REP'], ['pil', 'PIL'], ['neae', 'NEAE'], ['div', 'DIV'], ['pendientes', 'Con pendientes'], ['suspensasAnoPasado3', '3+ suspensas el curso pasado'],
  ['conflictivo', 'Conflictivo'], ['bilingue', 'Pide bilingüe'], ['exentoFrances', 'Exento de francés'], ['avisos', 'Con avisos'], ['matriculaNoCuadra', 'Matrícula no cuadra']
].map(([clave, etiqueta]) => ({ clave, etiqueta }));
/* Las etiquetas de la fila, en el orden de hoy. */
export const ETIQUETAS = [['rep', 'REP'], ['pil', 'PIL'], ['neae', 'NEAE'], ['div', 'DIV'], ['conflictivo', 'Conflictivo'], ['matriculaNoCuadra', 'Matrícula'], ['avisos', 'Avisos']];

/* Lo que todavía no puede dar esta app, y por qué (se dice en la pantalla, no se inventa la cuenta). */
export const APAGADOS_FIJOS = { matriculaNoCuadra: 'Llega con Matrícula y agrupamiento' };
export const APAGADOS_MARCAS = { conflictivo: 1, bilingue: 1, exentoFrances: 1 };

const normal = (t) => String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
const numero = (v) => { const t = String(v === null || v === undefined ? '' : v).trim().replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };

/* Las banderas de un alumno actual, a partir de su ficha montada y de sus marcas de Jefatura (o nada). Las que no se pueden saber aquí van `false`. */
export function banderasDeFicha(f, marcas) {
  const t = f.trayectoria || {}, interno = t.interno || {}, m = marcas || {}, sus = numero(interno.suspPasado);
  return { rep: normal(t.repiteActual) === 'SI', pil: normal(t.pil) === 'SI', neae: !!String((f.neae && f.neae.necesidades) || '').trim(), div: f.diversificacion === true,
    pendientes: !!(f.notas && f.notas.pendientes && f.notas.pendientes.n > 0), suspensasAnoPasado3: sus !== null && sus >= 3,
    conflictivo: !!m.conflictivo, bilingue: !!m.bilingue, exentoFrances: !!m.exentoFrances, avisos: (f.avisos || []).length > 0, matriculaNoCuadra: false };
}

/* Las filas del listado: una por alumno actual, sin repetir (si un número sale dos veces, vale la primera). `fichas`: [{ ficha, marcas }]. Cada fila: { id, nombre, curso, unidad, banderas }. */
export function filasDeListado(fichas) {
  const vistos = Object.create(null), sal = [];
  (fichas || []).forEach(function (x) {
    const f = x && x.ficha;
    if (!f || f.antiguo || vistos[String(f.id)]) return;
    vistos[String(f.id)] = true;
    sal.push({ id: f.id, nombre: f.nombre, curso: f.curso || '', unidad: (f.basicos && f.basicos.unidad) || '', banderas: banderasDeFicha(f, x.marcas) });
  });
  return sal;
}

/* Las unidades que hay, en orden de texto (como hoy). */
export function unidadesDe(filas) {
  const l = [];
  filas.forEach((a) => { if (a.unidad && l.indexOf(a.unidad) === -1) l.push(a.unidad); });
  return l.sort();
}
/* `activos`: { clave: true }. Los filtros marcados se suman: el alumno tiene que cumplirlos todos. `unidad` vacía = todo el centro. */
export function filtrar(filas, unidad, activos) {
  const claves = Object.keys(activos || {}).filter((k) => activos[k]);
  return filas.filter((a) => (!unidad || a.unidad === unidad) && claves.every((k) => a.banderas[k] === true));
}
/* Compara textos con < y >, como hoy (no con `localeCompare`). Los iguales, por nombre. */
export function ordenar(filas, campo, ascendente) {
  const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  return filas.slice().sort((a, b) => { const c = cmp(String(a[campo] || ''), String(b[campo] || '')) || cmp(a.nombre, b.nombre); return ascendente ? c : -c; });
}
export const etiquetasDe = (a) => ETIQUETAS.filter((e) => a.banderas[e[0]] === true).map((e) => e[1]);
export const resumen = (n) => n + (n === 1 ? ' alumno.' : ' alumnos.');

/* Lo que se compara con `ALUMNADO-BD.json` de hoy. Cada fila de hoy da su unidad y, de lo que ese fichero trae, las banderas que tienen su pareja aquí. */
export const COMPARABLES = [['rep', 'REP'], ['pil', 'PIL'], ['neae', 'NEAE'], ['pendientes', 'Con pendientes'], ['suspensasAnoPasado3', '3+ suspensas el curso pasado']];
/* La app de hoy guarda los datos de tipo sí/no como verdadero/falso (true/false) y lo que no sabe como nulo; aquí valen true y «SÍ». */
const esSi = (v) => v === true || normal(v) === 'SI';
export function banderasDeHoy(d) {
  const x = d || {}, sus = numero(x.suspensosAnterior), np = numero(x.numPendientes);
  return { rep: esSi(x.repiteCurso), pil: esSi(x.pil), neae: !!String(x.neae || '').trim(), pendientes: np !== null && np > 0, suspensasAnoPasado3: sus !== null && sus >= 3 };
}
/* `filas`: las de este listado; `deHoy`: [{ idEscolar, datos }] de ALUMNADO-BD.json. Devuelve { unidades: [{ unidad, nueva, hoy }], filas: [{ clave, etiqueta, nueva, hoy, distintos, lista: [{ id, curso, unidad, nueva, hoy }] }] }.
   «nueva» y «hoy» son cuántos alumnos tienen la bandera en cada app (entre los que están en las dos); `lista`, los que no coinciden. «Unidad» enseña los alumnos que están en otra unidad. */
export function compararListado(filas, deHoy) {
  const hoy = Object.create(null);
  (deHoy || []).forEach((a) => { hoy[String(a.idEscolar)] = a.datos || {}; });
  const u = Object.create(null), unid = { clave: 'unidad', etiqueta: 'Unidad', nueva: 0, hoy: 0, distintos: 0, lista: [] };
  const cuentas = COMPARABLES.map(([clave, etiqueta]) => ({ clave, etiqueta, nueva: 0, hoy: 0, distintos: 0, lista: [] }));
  filas.forEach(function (a) {
    const h = hoy[String(a.id)];
    if (!h) return;
    const uh = String(h.unidad === undefined || h.unidad === null ? '' : h.unidad).replace(/\s+/g, ' ').trim();
    (u[a.unidad] = u[a.unidad] || { unidad: a.unidad, nueva: 0, hoy: 0 }).nueva++;
    (u[uh] = u[uh] || { unidad: uh, nueva: 0, hoy: 0 }).hoy++;
    if (uh !== a.unidad) { unid.distintos++; unid.lista.push({ id: a.id, curso: a.curso, unidad: a.unidad, nueva: a.unidad || '—', hoy: uh || '—' }); }
    const bh = banderasDeHoy(h);
    cuentas.forEach(function (c) {
      const n = a.banderas[c.clave] === true, o = bh[c.clave] === true;
      if (n) c.nueva++;
      if (o) c.hoy++;
      if (n !== o) { c.distintos++; c.lista.push({ id: a.id, curso: a.curso, unidad: a.unidad, nueva: n ? 'Sí' : 'No', hoy: o ? 'Sí' : 'No' }); }
    });
  });
  return { unidades: Object.keys(u).sort().map((k) => u[k]), filas: [unid].concat(cuentas) };
}
