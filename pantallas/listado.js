/* «Listados»: el listado de alumnado de una unidad o de todo el centro, con los once filtros de hoy y las etiquetas de cada fila. Solo mira. `ctx`: { h, vaciar, R (reglas/listado.js), filas, apagados: { clave: motivo } }. */
export function pintarListado(c, ctx) {
  const { h, vaciar, R, filas } = ctx, apagados = ctx.apagados || {};
  const activos = {}, orden = { campo: 'nombre', asc: true };
  const resumen = h('p', { class: 'nota', id: 'resumen-listado' }), cuerpo = h('tbody', { id: 'filas-listado' });
  const sel = h('select', { id: 'sel-unidad', 'aria-label': 'Unidad' }, h('option', { value: '' }, 'Todo el centro'), R.unidadesDe(filas).map((u) => h('option', { value: u }, u)));
  const cajas = h('div', { class: 'filtros', id: 'filtros' }, R.BANDERAS.map((b) => {
    const i = h('input', { type: 'checkbox', 'data-filtro': b.clave, disabled: !!apagados[b.clave] });
    i.addEventListener('change', () => { if (i.checked) activos[b.clave] = true; else delete activos[b.clave]; pintar(); });
    return h('label', { class: 'filtro' + (apagados[b.clave] ? ' apagado' : ''), title: apagados[b.clave] || null }, i, ' ' + b.etiqueta, apagados[b.clave] ? h('span', { class: 'motivo' }, ' (' + apagados[b.clave] + ')') : null);
  }));
  const titulo = (campo, texto) => h('th', { class: 'ordena', id: 'orden-' + campo, tabindex: '0', onclick: () => { if (orden.campo === campo) orden.asc = !orden.asc; else { orden.campo = campo; orden.asc = true; } pintar(); } }, texto);
  function pintar() {
    const lista = R.ordenar(R.filtrar(filas, sel.value, activos), orden.campo, orden.asc);
    resumen.textContent = R.resumen(lista.length);
    vaciar(cuerpo);
    if (!lista.length) { cuerpo.append(h('tr', {}, h('td', { colspan: '3' }, 'Nadie cumple estos filtros.'))); return; }
    const trozo = document.createDocumentFragment();
    lista.forEach((a) => trozo.append(h('tr', { class: 'fila-alumno' }, h('td', {}, h('a', { href: '#/alumno/' + encodeURIComponent(a.id) }, a.nombre)), h('td', {}, a.unidad || '—'),
      h('td', {}, R.etiquetasDe(a).map((t) => h('span', { class: 'chip si' }, t))))));
    cuerpo.append(trozo);
  }
  sel.addEventListener('change', pintar);
  c.append(h('p', { class: 'volver' }, h('a', { href: '#/' }, '← Volver al buscador')), h('h2', {}, 'Listados'), h('p', {}, h('label', {}, 'Unidad: ', sel)), cajas, resumen,
    h('table', { class: 'tabla', id: 'tabla-listado' }, h('thead', {}, h('tr', {}, titulo('nombre', 'Alumno/a'), titulo('unidad', 'Unidad'), h('th', {}, 'Etiquetas'))), cuerpo));
  pintar();
}
