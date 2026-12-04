/* Las consultas guardadas de Estadísticas: las cuatro de partida de la app de hoy (EstadisticasConsultas.gs), qué es una definición válida y cómo se guarda y se borra una consulta. Solo hace cuentas y comprobaciones:
   no importa nada ni sabe de carpetas ni de pantallas. La definición guarda CLAVES del catálogo, nunca etiquetas:
   { conjunto: 'alumnado' | 'materias', filas: [clave], columna: clave | '', calculos: [{ tipo, dato, valor, etiqueta }], filtros: { clave: [valores] }, orden: { columna, sentido }, grafico: { calculo, tipo: 'barras' | 'sectores', enPdf } }.
   `tipo` de un cálculo: alumnos | distintos | cumplen | porcentaje | media | suma. `orden.columna`: -1 = por las filas; 0, 1… = esa columna de cifras. `sentido`: 1 o -1. */
export const CALCULOS = ['alumnos', 'distintos', 'cumplen', 'porcentaje', 'media', 'suma'];
export const CONJUNTOS = ['alumnado', 'materias'];
export const NOMBRE_MAX = 80;
const ALUMNOS = { tipo: 'alumnos', dato: '', valor: '', etiqueta: 'Alumnos' };
const SIN_ORDEN = { columna: -1, sentido: 1 };

/* Las de partida: escritas aquí, no se guardan en ningún sitio y no se borran. La primera es la que se abre la primera vez (la que pidió el director). */
export const DE_PARTIDA = [
  { id: 'base-direccion', nombre: 'Alumnado con pendientes de 2º a 4º de ESO (dirección)', definicion: { conjunto: 'alumnado', filas: ['nivel', 'unidad'], columna: '',
    calculos: [ALUMNOS, { tipo: 'cumplen', dato: 'tienePendiente', valor: 'Sí', etiqueta: 'Con alguna pendiente' }, { tipo: 'porcentaje', dato: 'tienePendiente', valor: 'Sí', etiqueta: '%' }],
    filtros: { nivel: ['2º ESO', '3º ESO', '4º ESO'] }, orden: SIN_ORDEN } },
  { id: 'base-repetidores', nombre: 'Repetidores por nivel y sexo', definicion: { conjunto: 'alumnado', filas: ['nivel'], columna: 'sexo',
    calculos: [{ tipo: 'cumplen', dato: 'repiteEsteCurso', valor: 'Sí', etiqueta: 'Repiten' }, { tipo: 'porcentaje', dato: 'repiteEsteCurso', valor: 'Sí', etiqueta: '%' }], filtros: {}, orden: SIN_ORDEN } },
  { id: 'base-religion', nombre: 'Religión o Atención educativa por unidad', definicion: { conjunto: 'alumnado', filas: ['nivel', 'unidad'], columna: 'religion', calculos: [ALUMNOS], filtros: { ensenanza: ['ESO'] }, orden: SIN_ORDEN } },
  { id: 'base-pendientes', nombre: 'Asignaturas pendientes: cuántos alumnos tiene cada una', definicion: { conjunto: 'alumnado', filas: ['asignaturasPendientes'], columna: '', calculos: [ALUMNOS],
    filtros: { tienePendiente: ['Sí'] }, orden: { columna: 0, sentido: -1 } } }
].map((c) => ({ id: c.id, nombre: c.nombre, definicion: JSON.parse(JSON.stringify(c.definicion)) }));

const limpioNombre = (n) => String(n === null || n === undefined ? '' : n).replace(/\s+/g, ' ').trim();
const sinTilde = (t) => limpioNombre(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* La definición, comprobada contra el catálogo (`catalogo`: [{ clave, etiqueta, tipo }]): lo que no se entiende se rechaza (lanza un Error con un mensaje en llano), no se guarda. Devuelve la definición limpia. */
export function definicionValida(def, catalogo) {
  if (!def || typeof def !== 'object') throw new Error('La consulta no tiene un formato que entienda.');
  const claves = {}; (catalogo || []).forEach((c) => { claves[c.clave] = c; });
  const dato = (k) => { if (!claves[k]) throw new Error('No conozco el dato «' + k + '».'); return k; };
  const limpia = { conjunto: CONJUNTOS.indexOf(def.conjunto) !== -1 ? def.conjunto : 'alumnado', filas: [], columna: '', calculos: [], filtros: {}, orden: { columna: -1, sentido: 1 } };
  (Array.isArray(def.filas) ? def.filas : []).forEach((k) => { if (limpia.filas.indexOf(dato(k)) === -1) limpia.filas.push(k); });
  if (limpia.filas.length > 8) throw new Error('Demasiados datos en las filas.');
  if (def.columna) limpia.columna = dato(def.columna);
  (Array.isArray(def.calculos) ? def.calculos : []).forEach((c) => {
    const tipo = String((c && c.tipo) || '');
    if (CALCULOS.indexOf(tipo) === -1) throw new Error('No conozco el cálculo «' + tipo + '».');
    const x = { tipo: tipo, dato: '', valor: '', etiqueta: String(c.etiqueta || '').trim().slice(0, 60) };
    if (tipo !== 'alumnos' && tipo !== 'distintos') x.dato = dato(c.dato);
    if (tipo === 'cumplen' || tipo === 'porcentaje') x.valor = String(c.valor === undefined || c.valor === null ? '' : c.valor);
    if ((tipo === 'media' || tipo === 'suma') && claves[x.dato].tipo !== 'numero') throw new Error('«' + claves[x.dato].etiqueta + '» no es un número: no sirve para ' + (tipo === 'media' ? 'una media' : 'una suma') + '.');
    limpia.calculos.push(x);
  });
  if (limpia.calculos.length > 12) throw new Error('Demasiados cálculos.');
  const filtros = def.filtros && typeof def.filtros === 'object' ? def.filtros : {};
  Object.keys(filtros).forEach((k) => { dato(k); if (!Array.isArray(filtros[k])) throw new Error('Un filtro tiene que ser una lista de valores.'); limpia.filtros[k] = filtros[k].map(String); });
  const o = def.orden && typeof def.orden === 'object' ? def.orden : {}, g = def.grafico && typeof def.grafico === 'object' ? def.grafico : {};
  limpia.grafico = { calculo: parseInt(g.calculo, 10) >= 0 ? parseInt(g.calculo, 10) : 0, tipo: g.tipo === 'sectores' ? 'sectores' : 'barras', enPdf: g.enPdf !== false };
  limpia.orden = { columna: parseInt(o.columna, 10) >= 0 ? parseInt(o.columna, 10) : -1, sentido: o.sentido === -1 || o.sentido === '-1' ? -1 : 1 };
  return limpia;
}

/* Las de partida y luego las guardadas, por nombre. `guardadas`: [{ id, nombre, definicion, quien, cuando }] (reglas/escritura.js, `consultasDe`). */
export function lista(guardadas) {
  const partida = DE_PARTIDA.map((c) => ({ id: c.id, nombre: c.nombre, definicion: c.definicion, base: true, quien: null, cuando: '' }));
  const mias = (guardadas || []).map((c) => ({ id: c.id, nombre: c.nombre, definicion: c.definicion, base: false, quien: c.quien || null, cuando: c.cuando || '' })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return partida.concat(mias);
}

/* Qué hay que hacer para guardar una consulta con ese nombre. `guardadas`: las de ahora; `quien`: { id }. Devuelve { ok: true, nombre, sustituye: id | '' } o { ok: false, motivo: 'existe-base' | 'existe-ajena' | 'existe-propia', id }.
   Sin `sustituir`, un nombre repetido de una consulta propia no se pisa (la pantalla pregunta); el de una ajena o el de una de partida nunca. Lanza si el nombre no vale. */
export function planDeGuardado(guardadas, nombre, sustituir, quien) {
  const nom = limpioNombre(nombre);
  if (!nom) throw new Error('Escribe un nombre para la consulta.');
  if (nom.length > NOMBRE_MAX) throw new Error('El nombre es demasiado largo (máximo ' + NOMBRE_MAX + ' letras).');
  if (DE_PARTIDA.some((c) => sinTilde(c.nombre) === sinTilde(nom))) return { ok: false, motivo: 'existe-base' };
  const previa = (guardadas || []).filter((c) => sinTilde(c.nombre) === sinTilde(nom))[0];
  if (!previa) return { ok: true, nombre: nom, sustituye: '' };
  if (!previa.quien || !quien || previa.quien.id !== quien.id) return { ok: false, motivo: 'existe-ajena', id: previa.id };
  return sustituir === true ? { ok: true, nombre: nom, sustituye: previa.id } : { ok: false, motivo: 'existe-propia', id: previa.id };
}
/* ¿Se puede borrar? Las de partida no; las guardadas, solo quien las guardó. Devuelve '' si sí, o el motivo en llano. Una que ya no está no es un error. */
export function motivoDeNoBorrar(guardadas, id, quien) {
  if (DE_PARTIDA.some((c) => c.id === id)) return 'Esta consulta viene con el programa y no se puede borrar.';
  const c = (guardadas || []).filter((x) => x.id === id)[0];
  if (!c) return '';
  return c.quien && quien && c.quien.id === quien.id ? '' : 'Esta consulta la guardó otra persona: solo ella puede borrarla.';
}
