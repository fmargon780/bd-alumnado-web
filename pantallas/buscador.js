/* La portada: una casilla que busca por nombre o por número de identificación escolar. */
export function pintarBuscador(contenedor, ctx) {
  const { buscar, lineaDeResultado, alumnos, h, vaciar } = ctx;
  const lista = h('ul', { class: 'resultados', id: 'resultados', hidden: true });
  const nota = h('div', { class: 'nota', id: 'nota-buscar' });
  const caja = h('input', { id: 'caja-buscar', type: 'search', autocomplete: 'off', placeholder: 'Nombre o número de identificación escolar', 'aria-label': 'Buscar alumno' });
  const pintar = function () {
    const r = buscar(alumnos, caja.value);
    vaciar(lista); nota.textContent = '';
    if (r.estado === 'corto') { lista.hidden = true; nota.textContent = caja.value.trim() ? 'Escribe al menos tres letras (o tres cifras) para buscar.' : ''; return; }
    lista.hidden = false;
    if (!r.resultados.length) { nota.textContent = 'No hay ningún alumno que encaje.'; lista.hidden = true; return; }
    r.resultados.forEach(function (a) {
      const l = lineaDeResultado(a);
      lista.append(h('li', {}, h('a', { href: '#/alumno/' + encodeURIComponent(a.id) }, h('span', { class: 'nombre' }, l.nombre), h('span', { class: 'donde' }, l.detalle))));
    });
    nota.textContent = r.hayMas ? 'Salen los 25 primeros de ' + r.total + '. Escribe más para afinar.' : (r.total === 1 ? '1 alumno.' : r.total + ' alumnos.');
  };
  caja.addEventListener('input', pintar);
  contenedor.append(caja, nota, lista);
  caja.focus();
}
