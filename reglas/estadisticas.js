/* Estadísticas: la cuenta. Recibe los alumnos (una fila por alumno, o por alumno y materia), una definición (filas, columna, cálculos, filtros) y devuelve la tabla. No importa nada ni sabe de pantallas,
   carpetas ni PDF. La lista de alumnos que hay detrás de una cifra (`alumnosDeCelda`) sale de la MISMA cuenta que la tabla. Copiada de `JsEstadisticasCalculo.html` de la app de hoy (web/estadisticas-calculo.js).
   `datos`: { catalogo: [{ clave, etiqueta, apartado, tipo: 'texto' | 'sino' | 'numero' | 'lista', orden? }], conjunto: 'alumnado' | 'materias', existe: { curso escolar: [claves que existen] | null },
   alumnos: [{ k: clave del alumno, n: nombre, u: unidad, c: curso escolar, v: [un valor por dato del catálogo] }] }.
   Definición: { conjunto, filas: [clave], columna: clave | '', calculos: [{ tipo: 'alumnos' | 'distintos' | 'cumplen' | 'porcentaje' | 'media' | 'suma', dato, valor, etiqueta }], filtros: { clave: [valores] }, orden: { columna, sentido }, grafico }. */
export const SIN_DATO = 'Sin dato';
export const NIVELES = ['1º ESO', '2º ESO', '3º ESO', '4º ESO', '1º BACH', '2º BACH'];
export const MAX_COLUMNAS = 30;
export const CELDA_SD = 'sin dato';   // una casilla de un dato que no existe en ese curso escolar
const NOMBRE_CUENTA = { alumnado: 'Alumnos', materias: 'Materias' };

export function preparar(datos) {
  const cat = {}, existe = {}, ex = (datos && datos.existe) || {};
  ((datos && datos.catalogo) || []).forEach((c, i) => { cat[c.clave] = { c: c, i: i }; });
  Object.keys(ex).forEach((cu) => { if (ex[cu]) { existe[cu] = {}; ex[cu].forEach((k) => { existe[cu][k] = true; }); } });
  return { alumnos: (datos && datos.alumnos) || [], cat: cat, lista: (datos && datos.catalogo) || [], existe: existe, conjunto: (datos && datos.conjunto) || 'alumnado' };
}
/* ¿Tiene este alumno el dato `clave`? Los de un curso anterior solo tienen los del historial. */
export function tieneDato(P, a, clave) { const e = a.c !== undefined ? P.existe[a.c] : null; return !e || e[clave] === true; }

/* Las etiquetas por las que se agrupa un alumno en un dato: una, o varias si el dato es una lista. */
export function etiquetas(campo, valor) {
  if (campo.tipo === 'lista') return valor && valor.length ? valor.map(String) : [SIN_DATO];
  if (valor === null || valor === undefined || valor === '') return [SIN_DATO];
  return [String(valor)];
}
const etiquetasDe = (P, a, clave) => { const k = P.cat[clave]; return k ? etiquetas(k.c, a.v[k.i]) : [SIN_DATO]; };

/* «2º ESO B» → [rango del nivel, resto]. */
function claveUnidad(u) {
  const m = /^(\d)\s*º\s*(BACH\w*|ESO)?\s*(.*)$/i.exec(String(u));
  if (!m) return [99, String(u)];
  return [(/BACH/i.test(m[2] || '') ? 4 : 0) + Number(m[1]), m[3]];
}
/* El orden natural de dos etiquetas de un dato. «Sin dato» va siempre al final. */
export function comparar(campo, a, b) {
  if (a === b) return 0;
  if (a === SIN_DATO) return 1;
  if (b === SIN_DATO) return -1;
  if (campo.orden === 'nivel') { const x = NIVELES.indexOf(a), y = NIVELES.indexOf(b); return (x === -1 ? 99 : x) - (y === -1 ? 99 : y) || String(a).localeCompare(String(b), 'es', { numeric: true }); }
  if (campo.orden === 'unidad') { const ca = claveUnidad(a), cb = claveUnidad(b); return (ca[0] - cb[0]) || String(ca[1]).localeCompare(String(cb[1]), 'es', { numeric: true }); }
  if (campo.tipo === 'sino') { const o = ['Sí', 'No', 'No aplica'], i = o.indexOf(a), j = o.indexOf(b); return (i === -1 ? 9 : i) - (j === -1 ? 9 : j); }
  if (campo.tipo === 'numero' || campo.orden === 'numero') { const p = parseFloat(a), q = parseFloat(b); if (!isNaN(p) && !isNaN(q)) return p - q; }
  return String(a).localeCompare(String(b), 'es', { numeric: true });
}

export function etiquetaCalculo(P, c) {
  if (c.etiqueta) return c.etiqueta;
  if (c.tipo === 'alumnos') return NOMBRE_CUENTA[P.conjunto] || 'Alumnos';
  if (c.tipo === 'distintos') return 'Alumnos distintos';
  const k = P.cat[c.dato], et = k ? k.c.etiqueta : c.dato;
  if (c.tipo === 'cumplen') return et + ': ' + c.valor;
  if (c.tipo === 'porcentaje') return '% ' + et + ': ' + c.valor;
  return (c.tipo === 'media' ? 'Media de ' : 'Suma de ') + et.charAt(0).toLowerCase() + et.slice(1);
}

/* Quita de una definición lo que ya no está en el catálogo. Devuelve { def, quitados: [claves] }. */
export function limpiarDefinicion(P, def) {
  const quitados = [], existe = (k) => { if (P.cat[k]) return true; if (quitados.indexOf(k) === -1) quitados.push(k); return false; };
  const d = JSON.parse(JSON.stringify(def || {}));
  d.conjunto = d.conjunto || 'alumnado';
  d.filas = (d.filas || []).filter(existe);
  d.columna = d.columna && existe(d.columna) ? d.columna : '';
  d.calculos = (d.calculos || []).filter((c) => c.tipo === 'alumnos' || c.tipo === 'distintos' || existe(c.dato));
  const f = {}; Object.keys(d.filtros || {}).forEach((k) => { if (existe(k)) f[k] = d.filtros[k]; });
  d.filtros = f; d.orden = d.orden || { columna: -1, sentido: 1 };
  const g = d.grafico || {};
  d.grafico = { calculo: g.calculo >= 0 && g.calculo < d.calculos.length ? g.calculo : 0, tipo: g.tipo === 'sectores' ? 'sectores' : 'barras', enPdf: g.enPdf === false ? false : true };
  return { def: d, quitados: quitados };
}

/* Los alumnos (posiciones en P.alumnos) que cumplen todos los filtros. Un dato de lista pasa si alguno de sus valores está marcado. */
export function incluidos(P, def) {
  const claves = Object.keys(def.filtros || {}).filter((k) => P.cat[k]), ids = [];
  P.alumnos.forEach((a, i) => {
    for (let j = 0; j < claves.length; j++) { const marcados = def.filtros[claves[j]], et = etiquetasDe(P, a, claves[j]); if (!et.some((e) => marcados.indexOf(e) !== -1)) return; }
    ids.push(i);
  });
  return ids;
}

function unCalculo(P, c, sub) {
  const n = sub.length;
  if (c.tipo === 'alumnos') return n;
  if (c.tipo === 'distintos') { const vistos = {}; let d = 0; sub.forEach((i) => { const q = P.alumnos[i].k; if (!vistos[q]) { vistos[q] = true; d++; } }); return d; }
  /* Solo cuentan los alumnos que tienen ese dato: si en esta casilla ninguno lo tiene, «sin dato» (no 0). */
  const con = sub.filter((j) => tieneDato(P, P.alumnos[j], c.dato));
  if (n && !con.length) return CELDA_SD;
  if (c.tipo === 'cumplen' || c.tipo === 'porcentaje') {
    const k = con.filter((i) => etiquetasDe(P, P.alumnos[i], c.dato).indexOf(c.valor) !== -1).length;
    return c.tipo === 'cumplen' ? k : (con.length ? k / con.length * 100 : null);
  }
  const ki = P.cat[c.dato];
  if (!ki) return c.tipo === 'suma' ? 0 : null;
  let suma = 0, cuenta = 0;
  con.forEach((i) => { const v = P.alumnos[i].v[ki.i]; if (v === null || v === undefined || v === '' || isNaN(Number(v))) return; suma += Number(v); cuenta++; });
  if (c.tipo === 'suma') return suma;
  return cuenta ? suma / cuenta : null;
}
/* Las cifras de un grupo de alumnos: por cada columna (y el total), cada cálculo. */
function celdasDe(P, def, ids, columnas, etColumna) {
  const out = [];
  columnas.forEach((cv) => { const sub = cv === null ? ids : ids.filter((i) => etColumna[i].indexOf(cv) !== -1); (def.calculos || []).forEach((c) => { out.push(unCalculo(P, c, sub)); }); });
  return out;
}

/* La tabla: { incluidos, alumnosDistintos, columnas: [valor | null (el total)], calculos, filas: [{ tipo: 'hoja' | 'sub', nivel, camino, texto?, celdas, ids }], total, hayLista, columnaDemasiada, ids }. */
export function calcular(P, def) {
  const calculos = (def.calculos || []).map((c) => ({ tipo: c.tipo, dato: c.dato || '', valor: c.valor === undefined ? '' : c.valor, etiqueta: etiquetaCalculo(P, c) }));
  const ids = incluidos(P, def), distintos = {}; ids.forEach((i) => { distintos[P.alumnos[i].k] = true; });
  const res = { incluidos: ids.length, alumnosDistintos: Object.keys(distintos).length, columnas: [], calculos: calculos, filas: [], total: null, hayLista: false, columnaDemasiada: 0, ids: ids };
  const campoCol = def.columna && P.cat[def.columna] ? P.cat[def.columna].c : null, filasCampos = (def.filas || []).filter((k) => P.cat[k]);
  res.hayLista = filasCampos.concat(campoCol ? [def.columna] : []).some((k) => P.cat[k].c.tipo === 'lista');
  const etColumna = {};
  let columnas = [null];
  if (campoCol) {
    const vistos = {};
    ids.forEach((i) => { etColumna[i] = etiquetasDe(P, P.alumnos[i], def.columna); etColumna[i].forEach((e) => { vistos[e] = true; }); });
    const valores = Object.keys(vistos);
    if (valores.length > MAX_COLUMNAS) { res.columnaDemasiada = valores.length; res.columnas = []; return res; }
    valores.sort((a, b) => comparar(campoCol, a, b));
    columnas = valores.concat([null]);
  }
  res.columnas = columnas;
  const nc = calculos.length, ci = def.orden && def.orden.columna >= 0 && def.orden.columna < columnas.length * nc ? def.orden.columna : -1, sentido = def.orden && def.orden.sentido === -1 ? -1 : 1;
  const celdas = (grupo) => celdasDe(P, def, grupo, columnas, etColumna);
  function construir(grupo, nivel, camino) {
    const campo = P.cat[filasCampos[nivel]].c, mapa = {}, claves = [];
    grupo.forEach((i) => { etiquetasDe(P, P.alumnos[i], filasCampos[nivel]).forEach((e) => { if (!mapa[e]) { mapa[e] = []; claves.push(e); } mapa[e].push(i); }); });
    const grupos = claves.map((e) => ({ v: e, ids: mapa[e], celdas: celdas(mapa[e]) }));
    grupos.sort((a, b) => {
      if (ci < 0) return comparar(campo, a.v, b.v) * sentido;
      const x = typeof a.celdas[ci] === 'number' ? a.celdas[ci] : -Infinity, y = typeof b.celdas[ci] === 'number' ? b.celdas[ci] : -Infinity;
      return (x === y ? 0 : (x < y ? -1 : 1)) * sentido || comparar(campo, a.v, b.v);
    });
    const ultimo = nivel === filasCampos.length - 1;
    grupos.forEach((g) => {
      const cam = camino.concat([g.v]);
      if (ultimo) res.filas.push({ tipo: 'hoja', nivel: nivel, camino: cam, celdas: g.celdas, ids: g.ids });
      else { construir(g.ids, nivel + 1, cam); res.filas.push({ tipo: 'sub', nivel: nivel, camino: cam, texto: 'Total ' + g.v, celdas: g.celdas, ids: g.ids }); }
    });
  }
  if (filasCampos.length && nc) construir(ids, 0, []);
  res.total = { tipo: 'total', nivel: 0, camino: [], texto: 'Total', celdas: nc ? celdas(ids) : [], ids: ids };
  return res;
}

/* Los alumnos detrás de la cifra `ci` (columna × cálculo) de la fila `k` (las filas y, al final, el total): de la MISMA cuenta que la tabla.
   Devuelve { ids, calculo, columna, fila, valores }: `valores[i]` es el valor del dato de cada alumno en una media o una suma. */
export function alumnosDeCelda(P, def, res, k, ci) {
  const fila = k < res.filas.length ? res.filas[k] : res.total, nc = res.calculos.length, calculo = res.calculos[ci % nc], columna = res.columnas[Math.floor(ci / nc)];
  let ids = fila.ids;
  if (columna !== null && columna !== undefined && def.columna) ids = ids.filter((i) => etiquetasDe(P, P.alumnos[i], def.columna).indexOf(columna) !== -1);
  if (calculo.tipo === 'cumplen' || calculo.tipo === 'porcentaje') ids = ids.filter((i) => etiquetasDe(P, P.alumnos[i], calculo.dato).indexOf(calculo.valor) !== -1);
  let valores = null;
  if ((calculo.tipo === 'media' || calculo.tipo === 'suma') && P.cat[calculo.dato]) { const ki = P.cat[calculo.dato].i; valores = ids.map((i) => { const v = P.alumnos[i].v[ki]; return v === null || v === undefined || v === '' ? '' : String(v).replace('.', ','); }); }
  return { ids: ids, calculo: calculo, columna: columna === undefined ? null : columna, fila: fila, valores: valores };
}
/* «2º ESO · 2º ESO B · Tiene alguna pendiente: Sí», en llano. */
export function tituloCelda(P, def, c) {
  let partes = c.fila.camino.slice();
  if (c.fila.tipo === 'total' || !partes.length) partes = ['Total'];
  if (c.columna !== null && def.columna) partes.push(P.cat[def.columna].c.etiqueta + ': ' + c.columna);
  if (c.calculo.tipo === 'cumplen' || c.calculo.tipo === 'porcentaje') partes.push(P.cat[c.calculo.dato].c.etiqueta + ': ' + c.calculo.valor);
  else if (c.calculo.tipo === 'media' || c.calculo.tipo === 'suma') partes.push(c.calculo.etiqueta);
  return partes.join(' · ');
}

/* Cómo se escribe una cifra: 12,5 %, media con dos decimales, «sin dato» y «–» donde no hay nada que calcular. */
const numeroEs = (v, d) => Number(v).toFixed(d).replace('.', ',');
export function formato(v, tipo) {
  if (v === CELDA_SD) return CELDA_SD;
  if (v === null || v === undefined) return '–';
  if (tipo === 'porcentaje') return numeroEs(v, 1) + ' %';
  if (tipo === 'media') return numeroEs(v, 2);
  if (tipo === 'suma') return Math.round(v) === v ? String(v) : numeroEs(v, 2);
  return String(v);
}
/* Los filtros, en llano: «Nivel: 2º ESO, 3º ESO · Sexo: Mujer». Sin filtros: todo el alumnado. */
export function textoFiltros(P, def) {
  const partes = [];
  Object.keys(def.filtros || {}).forEach((k) => { if (!P.cat[k]) return; const v = def.filtros[k]; partes.push(P.cat[k].c.etiqueta + ': ' + (v.length <= 8 ? v.join(', ') : v.slice(0, 8).join(', ') + ' y ' + (v.length - 8) + ' más')); });
  return partes.length ? partes.join(' · ') : 'todo el alumnado';
}
/* Los datos que usa la consulta (filas, columna, cálculos, filtros), sin repetir: las columnas de la segunda hoja del Excel. */
export function clavesUsadas(P, def) {
  const claves = [], meter = (k) => { if (k && P.cat[k] && claves.indexOf(k) === -1) claves.push(k); };
  (def.filas || []).forEach(meter); meter(def.columna); (def.calculos || []).forEach((c) => meter(c.dato)); Object.keys(def.filtros || {}).forEach(meter);
  return claves;
}
/* El resultado aplanado, para el PDF y el Excel: títulos y filas de texto con sus cifras. */
export function matriz(P, def, res) {
  const filasCampos = (def.filas || []).filter((k) => P.cat[k]), nf = Math.max(1, filasCampos.length), nc = res.calculos.length;
  const titulosFila = filasCampos.length ? filasCampos.map((k) => P.cat[k].c.etiqueta) : [''];
  const grupos = def.columna && P.cat[def.columna] ? res.columnas.map((cv) => ({ texto: cv === null ? 'Total' : cv, span: nc })) : null, titulos = titulosFila.slice();
  res.columnas.forEach(() => { res.calculos.forEach((c) => { titulos.push(c.etiqueta); }); });
  const valores = (celdas) => celdas.map((v, j) => ({ v: v, tipo: res.calculos[j % nc].tipo, texto: formato(v, res.calculos[j % nc].tipo) }));
  const cuerpo = []; let previo = [];
  res.filas.forEach((f) => {
    const et = [];
    if (f.tipo === 'hoja') {
      for (let i = 0; i < nf; i++) { const repetido = i < f.camino.length - 1 && previo.slice(0, i + 1).join('\u0001') === f.camino.slice(0, i + 1).join('\u0001'); et.push(repetido ? '' : (f.camino[i] === undefined ? '' : f.camino[i])); }
      previo = f.camino; cuerpo.push({ tipo: 'hoja', etiquetas: et, desde: 0, valores: valores(f.celdas) });
    } else { for (let j = 0; j < nf; j++) et.push(j === f.nivel ? f.texto : ''); previo = []; cuerpo.push({ tipo: 'sub', etiquetas: et, desde: f.nivel, valores: valores(f.celdas) }); }
  });
  const tot = []; for (let t = 0; t < nf; t++) tot.push(t === 0 ? 'Total' : '');
  cuerpo.push({ tipo: 'total', etiquetas: tot, desde: 0, valores: valores(res.total.celdas) });
  return { nf: nf, nc: nc, titulosFila: titulosFila, grupos: grupos, titulos: titulos, cuerpo: cuerpo };
}
