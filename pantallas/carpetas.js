/* Señalar las dos carpetas (la del Centro de datos y la propia de la app), dar permiso otra vez y cambiarlas. */
function fila(h, titulo, ayuda, estado, boton) {
  return h('div', { class: 'caja' }, h('div', { class: 'fila-dos' }, h('strong', {}, titulo), h('span', { class: 'nota' }, estado), boton), h('div', { class: 'nota' }, ayuda));
}

/* `ctx`: { carpetas: { centro, app }, permisos: { centro, app }, elegir(clave), darPermiso(clave), mensaje } */
export function pintarCarpetas(contenedor, ctx) {
  const h = ctx.h;
  const estado = function (clave) {
    if (!ctx.carpetas[clave]) return 'Sin señalar';
    if (ctx.permisos[clave] && ctx.permisos[clave] !== 'granted') return 'Falta el permiso de este ordenador';
    return 'Señalada: ' + (ctx.carpetas[clave].name || '');
  };
  const boton = function (clave) {
    const falta = ctx.carpetas[clave] && ctx.permisos[clave] && ctx.permisos[clave] !== 'granted';
    return h('button', { class: ctx.carpetas[clave] && !falta ? '' : 'principal', id: 'boton-' + clave, onclick: function () { (falta ? ctx.darPermiso : ctx.elegir)(clave); } },
      falta ? 'Dar permiso' : (ctx.carpetas[clave] ? 'Cambiar' : 'Señalar la carpeta'));
  };
  contenedor.append(...[
    h('h1', {}, 'Las dos carpetas'),
    h('p', {}, 'La primera vez, en cada ordenador, hay que señalar dos carpetas. La aplicación las recuerda.'),
    ctx.mensaje ? h('div', { class: 'aviso', id: 'mensaje-carpetas' }, ctx.mensaje) : null,
    fila(h, 'Centro de datos', 'La carpeta «CENTRO DE DATOS» de Drive para ordenadores («Google Drive» en un Chromebook). Solo se lee.', estado('centro'), boton('centro')),
    fila(h, 'BD ALUMNADO', 'La carpeta propia de la aplicación, en la cuenta de administración del centro. Aquí se guardará lo que se escriba.', estado('app'), boton('app')),
    ctx.carpetas.centro && ctx.carpetas.app && ctx.volver ? h('p', {}, h('button', { class: 'principal', onclick: ctx.volver }, 'Seguir')) : null
  ].filter(Boolean));
}
