/* Elegir quién usa la app en este ordenador (una vez; se recuerda). */
export function pintarQuien(contenedor, personas, alElegir, h) {
  const lista = h('select', { id: 'elegir-quien' }, h('option', { value: '' }, '— elige tu nombre —'), personas.map(function (p, i) { return h('option', { value: String(i) }, p.nombre); }));
  contenedor.append(h('h1', {}, '¿Quién eres?'), h('p', {}, 'Se elige una vez en este ordenador y se recuerda. Sirve para firmar lo que se escriba.'),
    h('div', { class: 'fila-dos' }, lista, h('button', { class: 'principal', id: 'quien-listo', onclick: function () { if (lista.value !== '') alElegir(personas[+lista.value]); } }, 'Entrar'),
      h('button', { id: 'quien-sin-nombre', onclick: function () { alElegir(null); } }, 'Entrar sin nombre')));
}
