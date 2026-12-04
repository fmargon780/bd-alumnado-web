/* La página «Comparar con la app de hoy»: por cada dato que calcula esta app (PIL, repeticiones, permanencias, materias no superadas, NEAE), cuántos alumnos tienen un valor distinto del de la app de hoy.
   Cada cifra distinta de 0 se puede pulsar y enseña, justo debajo de su fila, esos alumnos con lo que dice cada app. Solo en pantalla: no se guarda nada. `r`: el resultado de reglas/comparar.js (o `estado` si no se pudo leer); `nombres`: { id: nombre }. */
export function pintarComparar(contenedor, ctx) {
  const { h, estado, r, fechaLegible, generado } = ctx, nombres = ctx.nombres || {};
  contenedor.append(h('p', { class: 'volver' }, h('a', { href: '#/' }, '← Volver al buscador')), h('h2', {}, 'Comparar con la app de hoy'));
  if (estado !== 'ok') {
    contenedor.append(h('div', { class: 'aviso', id: 'aviso-comparar' }, estado === 'sin-fichero' ? 'El Centro de datos no trae ALUMNADO-BD.json: no hay con qué comparar.' : 'No he podido leer ALUMNADO-BD.json del Centro de datos.'));
    return;
  }
  const nombreDe = (x) => nombres[String(x.id)] || 'Sin nombre (' + x.id + ')';
  const rango = (c) => { const t = String(c || ''); return [/ESO/i.test(t) ? 0 : /Bach/i.test(t) ? 1 : t ? 2 : 3, (t.match(/\d+/) || ['9'])[0]].join('-'); };
  const ordenar = (l) => l.slice().sort((a, b) => rango(a.curso).localeCompare(rango(b.curso)) || (a.curso || '').localeCompare(b.curso || '', 'es') || (a.unidad || '').localeCompare(b.unidad || '', 'es') || nombreDe(a).localeCompare(nombreDe(b), 'es'));
  /* Una sola lista abierta en toda la página, justo debajo de la fila (o de la frase) de la cifra pulsada. `abrir` la cierra si es la misma cifra. */
  let abierta = null;
  function abrir(boton, clave, id, contenido) {
    const previa = abierta; if (previa) { previa.nodo.remove(); previa.boton.classList.remove('abierta'); abierta = null; }
    if (previa && previa.clave === clave) return;
    const fila = boton.closest('tr'), nodo = fila ? h('tr', { id }, h('td', { colspan: String(fila.closest('table').rows[0].cells.length) }, ...contenido)) : h('div', { id }, ...contenido);
    (fila || boton.closest('p')).after(nodo); boton.classList.add('abierta'); abierta = { clave, boton, nodo }; nodo.scrollIntoView({ block: 'nearest' });
  }
  function mostrar(boton, clave, titulo, cuantos, lista, doble, enlazar) {
    const conPorQue = !doble && lista.some((x) => x.porQue);
    abrir(boton, clave, 'lista-comparar', [h('h3', { id: 'titulo-lista' }, titulo + ': ' + cuantos + (cuantos === 1 ? ' alumno' : ' alumnos') + (doble ? (cuantos === 1 ? ' distinto' : ' distintos') : '')),
      h('table', { class: 'tabla' }, h('thead', {}, h('tr', {}, ['Alumno', 'Curso', 'Unidad'].concat(doble ? ['App nueva', 'App de hoy', 'Por qué'] : conPorQue ? ['Por qué'] : []).map((t) => h('th', {}, t)))),
        h('tbody', {}, ordenar(lista).map((x) => h('tr', {}, h('td', {}, enlazar ? h('a', { href: '#/alumno/' + encodeURIComponent(x.id) }, nombreDe(x)) : nombreDe(x)), h('td', {}, x.curso || '—'), h('td', {}, x.unidad || '—'),
          ...(doble ? [h('td', {}, x.nueva || '—'), h('td', {}, x.hoy || '—'), h('td', { class: 'por-que' }, x.porQue || '')] : conPorQue ? [h('td', { class: 'por-que' }, x.porQue || '')] : [])))))]);
  }
  const cifra = (n, clave, titulo, lista, doble, enlazar) => (n ? h('button', { type: 'button', class: 'cifra', 'data-lista': clave, onclick: (e) => mostrar(e.currentTarget, clave, titulo, n, lista, doble, enlazar) }, String(n)) : document.createTextNode('0'));
  /* Los informes por unidad: alumnos de cada informe y alumnos que difieren en las columnas de materias. */
  const informes = (i) => (i.sinDatos ? [h('h3', {}, 'Los informes por unidad'), h('p', { class: 'aviso', id: 'aviso-comparar-informes' }, 'No se pueden comparar las columnas de materias: ' + i.sinDatos)] : [h('h3', {}, 'Los informes por unidad'),
    h('p', { class: 'nota', id: 'nota-comparar-informes' }, 'Alumnos de cada informe y, entre los que están en las dos apps, cuántos difieren en cada columna de materias (la lista de cada una se compara sin importar con qué se unan las abreviaturas).'),
    h('table', { class: 'tabla', id: 'tabla-comparar-informes' }, h('thead', {}, h('tr', {}, ['Columna', 'Comparados', 'Distintos'].map((t) => h('th', {}, t)))),
      h('tbody', {}, i.filas.map((f) => h('tr', { 'data-dato': 'informe-' + f.clave }, h('td', {}, f.etiqueta), h('td', {}, String(f.comparados)), h('td', { class: f.distintos ? 'error' : '' }, cifra(f.distintos, 'informe-' + f.clave, f.etiqueta, f.lista, true, true)))))),
    h('table', { class: 'tabla', id: 'tabla-comparar-informes-unidades' }, h('thead', {}, h('tr', {}, ['Unidad con informe', 'Alumnos en esta app', 'Alumnos en la app de hoy'].map((t) => h('th', {}, t)))),
      h('tbody', {}, i.unidades.map((u) => h('tr', { class: u.nueva !== u.hoy ? 'error' : '' }, h('td', {}, u.unidad || '—'), h('td', {}, String(u.nueva)), h('td', {}, String(u.hoy))))))]);
  /* Las materias pendientes (relación de pendientes y hojas de «enterado» y de seguimiento): por etapa, alumnos con pendientes y materias pendientes de cada app, y en cuántos alumnos de los que están en las dos difiere el número. */
  const pendientes = (p) => [h('h3', {}, 'Las materias pendientes'), h('p', { class: 'nota', id: 'nota-comparar-pendientes' }, 'Alumnos con pendientes y materias pendientes de cada app, por etapa; y, entre los alumnos que están en las dos, cuántos tienen un número de pendientes distinto. Esta app cuenta además como pendientes las materias de un curso anterior que el alumno tiene en su matrícula; la app de hoy no: esa es la diferencia esperada.'),
    h('table', { class: 'tabla', id: 'tabla-comparar-pendientes' }, h('thead', {}, h('tr', {}, ['Etapa', 'Alumnos con pendientes (esta app / la de hoy)', 'Materias pendientes (esta app / la de hoy)', 'Comparados', 'Distintos'].map((t) => h('th', {}, t)))),
      h('tbody', {}, p.etapas.map((e) => h('tr', { 'data-dato': 'pendientes-' + e.etapa }, h('td', {}, e.etiqueta), h('td', { class: e.alumnosNueva !== e.alumnosHoy ? 'error' : '' }, e.alumnosNueva + ' / ' + e.alumnosHoy), h('td', { class: e.materiasNueva !== e.materiasHoy ? 'error' : '' }, e.materiasNueva + ' / ' + e.materiasHoy),
        h('td', {}, String(e.comparados)), h('td', { class: e.distintos ? 'error' : '' }, cifra(e.distintos, 'pendientes-' + e.etapa, 'Pendientes · ' + e.etiqueta, e.lista, true, true))))))];
  /* Las cuatro consultas de partida de Estadísticas: casilla a casilla, esta app contra las cifras que da la regla con los alumnos de la app de hoy. Cada cifra distinta de 0 enseña, debajo, las casillas que no coinciden. */
  const consultas = (cs) => [h('h3', {}, 'Las consultas de Estadísticas'), h('p', { class: 'nota', id: 'nota-comparar-consultas' }, 'Las cuatro consultas que vienen con el programa, contadas con los alumnos de esta app y con los de la app de hoy: cuántas casillas de la tabla salen distintas.'),
    h('table', { class: 'tabla', id: 'tabla-comparar-consultas' }, h('thead', {}, h('tr', {}, ['Consulta', 'Casillas', 'Distintas', 'Sin datos en esta app'].map((t) => h('th', {}, t)))),
      h('tbody', {}, cs.map((q) => h('tr', { 'data-dato': 'consulta-' + q.id }, h('td', {}, q.nombre), h('td', {}, String(q.celdas)), h('td', { class: q.distintas ? 'error' : '' }, q.distintas ? h('button', { type: 'button', class: 'cifra', 'data-lista': 'consulta-' + q.id, onclick: (e) => abrir(e.currentTarget, 'consulta-' + q.id, 'lista-consultas', [h('h3', { id: 'titulo-lista-consultas' }, q.nombre + ': ' + q.distintas + (q.distintas === 1 ? ' casilla distinta' : ' casillas distintas')), h('table', { class: 'tabla' }, h('thead', {}, h('tr', {}, ['Fila', 'Columna', 'Cifra', 'App nueva', 'App de hoy'].map((t) => h('th', {}, t)))),
          h('tbody', {}, q.lista.map((x) => h('tr', {}, h('td', {}, x.fila), h('td', {}, x.columna || '—'), h('td', {}, x.calculo), h('td', {}, x.nueva), h('td', {}, x.hoy)))))])
       }, String(q.distintas)) : document.createTextNode('0')), h('td', {}, q.sinDatos.length ? q.sinDatos.join(', ') : '—')))))];
  contenedor.append(h('p', { class: 'nota', id: 'nota-comparar' }, 'Se comparan ' + r.comparados + ' alumnos de este curso que están en las dos' + (generado ? ' (los datos de la app de hoy son del ' + fechaLegible(generado) + ')' : '') + '.'),
    h('table', { class: 'tabla', id: 'tabla-comparar' }, h('thead', {}, h('tr', {}, ['Dato', 'Comparados', 'Distintos', 'Dónde (curso: alumnos)'].map((t) => h('th', {}, t)))),
      h('tbody', {}, r.filas.map((f) => h('tr', { 'data-dato': f.clave }, h('td', {}, f.etiqueta), h('td', {}, String(f.comparados)), h('td', { class: f.distintos ? 'error' : '' }, cifra(f.distintos, f.clave, f.etiqueta, f.lista, true, true)),
        h('td', {}, Object.keys(f.porCurso).sort().map((c) => c + ': ' + f.porCurso[c]).join(' · ') || '—'))))),
    ...(r.listado ? [h('h3', {}, 'El listado de alumnado'), h('p', { class: 'nota', id: 'nota-comparar-listado' }, 'Se cuentan solo los alumnos que están en las dos apps. DIV, Conflictivo, Pide bilingüe, Exento de francés, Con avisos y Matrícula no cuadra no se comparan: la app de hoy no los deja en su fichero.'), h('table', { class: 'tabla', id: 'tabla-comparar-listado' }, h('thead', {}, h('tr', {}, ['Filtro', 'Alumnos en esta app', 'Alumnos en la app de hoy', 'Distintos'].map((t) => h('th', {}, t)))),
      h('tbody', {}, r.listado.filas.map((f) => h('tr', { 'data-dato': 'listado-' + f.clave }, h('td', {}, f.etiqueta), h('td', {}, f.clave === 'unidad' ? '—' : String(f.nueva)), h('td', {}, f.clave === 'unidad' ? '—' : String(f.hoy)),
        h('td', { class: f.distintos ? 'error' : '' }, cifra(f.distintos, 'listado-' + f.clave, f.etiqueta, f.lista, true, true)))))),
      h('table', { class: 'tabla', id: 'tabla-comparar-unidades' }, h('thead', {}, h('tr', {}, ['Unidad', 'Alumnos en esta app', 'Alumnos en la app de hoy'].map((t) => h('th', {}, t)))),
        h('tbody', {}, r.listado.unidades.map((u) => h('tr', { class: u.nueva !== u.hoy ? 'error' : '' }, h('td', {}, u.unidad || '—'), h('td', {}, String(u.nueva)), h('td', {}, String(u.hoy))))))] : []),
    ...(r.informes ? informes(r.informes) : []),
    ...(r.pendientes ? pendientes(r.pendientes) : []),
    ...(r.consultas ? consultas(r.consultas) : []),
    h('p', { class: 'nota' }, cifra(r.soloNueva, 'solo-nueva', 'De esta app y no de la app de hoy', r.listaSoloNueva, false, true), ' alumnos de esta app no están en la app de hoy y ', cifra(r.soloHoy, 'solo-hoy', 'De la app de hoy y no de esta app', r.listaSoloHoy, false, false), ' de la app de hoy no están aquí.'));
}
