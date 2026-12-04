/* La página «Qué tomo del Centro de datos»: una tabla a todo el ancho, una línea por cada listado o conjunto del Centro de datos. */
export function pintarQueTomo(contenedor, { h, filas, nuevos, fechaLegible }) {
  contenedor.append(h('p', {}, h('a', { href: '#/' }, '← Volver al buscador')), h('h1', {}, 'Qué tomo del Centro de datos'),
    h('p', { class: 'nota' }, 'Cada cosa que ofrece el Centro de datos, de cuándo es lo último que hay y qué hace esta aplicación con ella.'),
    nuevos ? h('div', { class: 'aviso', id: 'hay-nuevos' }, nuevos === 1 ? 'Hay 1 cosa nueva sin decidir (arriba).' : 'Hay ' + nuevos + ' cosas nuevas sin decidir (arriba).') : null,
    h('table', { class: 'tabla', id: 'tabla-que-tomo' }, h('thead', {}, h('tr', {}, h('th', {}, 'Qué es'), h('th', {}, 'Lo último que hay'), h('th', {}, 'Qué hago con ello'))),
      h('tbody', {}, filas.map(function (f) { return h('tr', { class: f.nuevo ? 'nuevo' : '' }, h('td', {}, f.nombre), h('td', {}, fechaLegible(f.ultimo) || '—'), h('td', {}, f.uso)); }))));
}
