/* «Comparar con la app de hoy» de Estadísticas: las cifras de las cuatro consultas de partida, calculadas con la regla de esta app sobre los alumnos de esta app y sobre los de `ALUMNADO-BD.json` (lo que dejó la app de hoy
   en el Centro de datos), casilla a casilla. Solo hace cuentas: no importa nada ni sabe de pantallas. El catálogo (reglas/estadisticas-catalogo.js, `C`) y la cuenta (reglas/estadisticas.js, `E`) se le pasan. */
const norm = (t) => String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
const siNo = (v) => { if (v === true) return 'Sí'; if (v === false) return 'No'; const n = norm(v); return n === 'si' ? 'Sí' : n === 'no' ? 'No' : ''; };
const listaDe = (v) => {
  const t = Array.isArray(v) ? v.map(String).join(',') : String(v === null || v === undefined ? '' : v), i = t.indexOf(':'), r = [];
  (i === -1 ? t : t.slice(i + 1)).split(',').forEach((x) => { x = x.trim(); if (x && x !== '?' && r.indexOf(x) === -1) r.push(x); });
  return r;
};

/* Los alumnos de `ALUMNADO-BD.json` ([{ idEscolar, datos }]) con la forma de reglas/estadisticas.js: solo los datos que usan las cuatro consultas (nivel, enseñanza, unidad, sexo, repite, pendientes y religión). */
export function alumnosDeHoy(C, deHoy, cat, ctx, R) {
  return (deHoy || []).filter((a) => a && a.datos && a.datos.curso && a.matriculado !== false).map((a) => {
    const d = a.datos, nivel = C.nivelDe(d.curso, R), n = C.numeroDe(d.numPendientes), pend = listaDe(d.pendientes);
    const valores = { cursoEscolar: ctx.curso, ensenanza: C.ensenanzaDe(nivel), nivel: nivel, unidad: String(d.unidad || '').trim(), sexo: C.sexoDe(d.sexo), repiteEsteCurso: siNo(d.repiteCurso),
      tienePendiente: (n !== null ? n : pend.length) > 0 ? 'Sí' : 'No', numPendientes: n !== null ? n : pend.length, asignaturasPendientes: pend, religion: String(d.religion || '').trim() };
    return { k: 'id:' + a.idEscolar, n: String(d.alumno || a.idEscolar), u: valores.unidad, c: ctx.curso, v: C.vectorDe(cat, valores) };
  });
}

/* Las cifras de una tabla como casillas: { clave: { fila, columna, calculo, texto } }. La clave no depende de las tildes ni de los paréntesis (una pendiente sale «MAT 1º» aquí y «Mat (1º)» en la de hoy). */
function casillas(E, res) {
  const out = {}, filas = res.filas.concat([res.total]), nc = res.calculos.length;
  filas.forEach((f) => {
    const fila = f.tipo === 'total' ? 'Total' : f.tipo === 'sub' ? f.texto : f.camino.join(' · ');
    res.columnas.forEach((cv, i) => res.calculos.forEach((c, j) => {
      const columna = cv === null ? '' : cv, k = [f.tipo === 'hoja' ? 'h' : f.tipo === 'sub' ? 's' : 't', norm(fila), norm(columna), j].join('|');
      out[k] = { fila: fila, columna: columna, calculo: c.etiqueta, texto: E.formato(f.celdas[i * nc + j], c.tipo) };
    }));
  });
  return out;
}

/* `definiciones`: [{ id, nombre, definicion }]; `nueva` y `hoy`: los datos (como los da `datosDe`) de cada app. Devuelve [{ id, nombre, celdas, distintas, sinDatos, lista: [{ fila, columna, calculo, nueva, hoy }] }].
   Una casilla que está en una sola de las dos cuenta como distinta (el valor que falta se escribe «—»). `sinDatos`: los datos de la consulta que esta app no ofrece (la consulta se compara sin ellos). */
export function compararConsultas(E, definiciones, nueva, hoy) {
  const Pn = E.preparar(nueva), Ph = E.preparar(hoy);
  return definiciones.map((q) => {
    const limpia = E.limpiarDefinicion(Pn, q.definicion), def = limpia.def, a = casillas(E, E.calcular(Pn, def)), b = casillas(E, E.calcular(Ph, def)), lista = [];
    Object.keys(a).concat(Object.keys(b).filter((k) => !a[k])).forEach((k) => {
      const x = a[k], y = b[k], t = x || y;
      if (!x || !y || x.texto !== y.texto) lista.push({ fila: t.fila, columna: t.columna, calculo: t.calculo, nueva: x ? x.texto : '—', hoy: y ? y.texto : '—' });
    });
    return { id: q.id, nombre: q.nombre, celdas: Object.keys(a).length, distintas: lista.length, sinDatos: limpia.quitados, lista: lista };
  });
}
