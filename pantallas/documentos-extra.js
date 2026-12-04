/* Dos recuadros de «Documentos»: «Imprimir juntos» (un solo PDF con varios documentos de varias unidades, que no se guarda) y «Texto de las hojas» (el texto de la relación, del «enterado» y del seguimiento, que se edita aquí y se
   guarda en la carpeta de la app). No calcula nada: dibuja lo que le da quien la llama (`J` y `T`, que monta js/documentos.js) y avisa de lo que se pulsa (`a`). */

/* `J`: { abierto, docs: [{ clave, titulo, marcado }], unidades: [{ unidad, marcada }], todas, trabajando, mensaje, enlace: { href, nombre } | null }. */
export function pintarJuntos(c, J, h, a) {
  c.append(h('p', {}, h('button', { type: 'button', id: 'imprimir-juntos', 'aria-expanded': String(!!J.abierto), onclick: () => a.alternarJuntos() }, 'Imprimir juntos')));
  if (!J.abierto) return;
  const caja = h('div', { class: 'caja', id: 'caja-juntos' }, h('h3', {}, 'Imprimir juntos'),
    h('p', { class: 'nota' }, 'Un solo PDF con lo que marques, ordenado por unidad y, dentro, por documento; cada documento empieza en hoja nueva. No se guarda en la carpeta ni cambia el estado de ningún documento: usa los datos de ahora.'),
    h('p', {}, h('strong', {}, 'Documentos')), h('div', { class: 'fila-dos' }, J.docs.map((d) => h('label', {}, h('input', { type: 'checkbox', 'data-juntos-doc': d.clave, checked: d.marcado, disabled: !!J.trabajando, onchange: (e) => a.marcarDoc(d.clave, e.target.checked) }), ' ' + d.titulo))),
    h('p', {}, h('strong', {}, 'Unidades'), ' ', h('label', {}, h('input', { type: 'checkbox', id: 'juntos-todas', checked: J.todas, disabled: !!J.trabajando, onchange: (e) => a.marcarTodas(e.target.checked) }), ' Todas')),
    h('div', { class: 'fila-dos' }, J.unidades.map((u) => h('label', {}, h('input', { type: 'checkbox', 'data-juntos-unidad': u.unidad, checked: u.marcada, disabled: !!J.trabajando, onchange: (e) => a.marcarUnidad(u.unidad, e.target.checked) }), ' ' + u.unidad))),
    h('p', {}, h('button', { type: 'button', class: 'principal', id: 'hacer-juntos', disabled: !!J.trabajando, onclick: () => a.hacerJuntos() }, 'Hacer el PDF para imprimir'), ' ', h('span', { id: 'progreso-juntos', 'aria-live': 'polite' }, J.trabajando || '')));
  if (J.mensaje) caja.append(h('p', { class: 'aviso', id: 'mensaje-juntos' }, J.mensaje));
  if (J.plan) caja.append(h('ul', { id: 'plan-juntos' }, J.plan.map((x) => h('li', { 'data-unidad': x.unidad }, x.unidad + ': ' + x.docs.join(' · ')))));
  if (J.enlace) caja.append(h('p', {}, h('a', { href: J.enlace.href, target: '_blank', id: 'enlace-juntos', download: J.enlace.nombre }, 'Abrir el PDF otra vez (' + J.enlace.nombre + ')')));
  c.append(caja);
}

/* `T`: { abierto, etapa, claves: [{ clave, etiqueta, valor, cambiado }], puede, motivo, mensaje, trabajando }. Los textos no guardados se leen de las casillas al pulsar. */
export function pintarTexto(c, T, h, a) {
  c.append(h('p', {}, h('button', { type: 'button', id: 'texto-hojas-abrir', 'aria-expanded': String(!!T.abierto), onclick: () => a.alternarTexto() }, 'Texto de las hojas')));
  if (!T.abierto) return;
  const casillas = [], leer = () => { const v = {}; casillas.forEach((x) => { v[x.getAttribute('data-clave')] = x.value; }); return v; };
  const caja = h('div', { class: 'caja', id: 'caja-texto' }, h('h3', {}, 'Texto de las hojas'),
    h('p', { class: 'nota' }, 'El texto de la relación de pendientes, de la hoja de «enterado» y de la de seguimiento mensual. Marcas: {ALUMNO} {CURSO} {UNIDAD} {CURSO_ESCOLAR} {FECHA} {LOCALIDAD} {TUTOR_UNIDAD} {TUTORES_LEGALES} {N_PENDIENTES} y {MATERIAS} (sola en su párrafo: sale como tabla). ' +
      'Alumnado: [masculino|femenino], por ejemplo «[D.|D.ª]» (sin saber el sexo salen las dos formas). Tutor o tutora: [T:Tutor|Tutora|Tutoría]. Los párrafos vacíos no salen. Cambiar el texto pone las hojas en «Ha cambiado».'),
    h('p', {}, h('label', {}, 'Etapa ', h('select', { id: 'texto-etapa', disabled: !!T.trabajando, onchange: (e) => a.etapaTexto(e.target.value, leer()) }, ['ESO', 'BACH'].map((e) => h('option', { value: e, selected: e === T.etapa }, e === 'ESO' ? 'ESO' : 'Bachillerato'))))));
  if (!T.puede) caja.append(h('div', { class: 'aviso', id: 'aviso-texto' }, T.motivo));
  T.claves.forEach((k) => { const x = h('textarea', { id: 'texto-' + k.clave, 'data-clave': k.clave, rows: k.valor.length > 120 ? 4 : 1, style: 'width:100%', disabled: !T.puede || !!T.trabajando }, k.valor); casillas.push(x); caja.append(h('p', {}, h('label', {}, h('strong', {}, k.etiqueta + (k.cambiado ? ' (cambiado)' : '')), h('br'), x))); });
  caja.append(h('p', {}, h('button', { type: 'button', class: 'principal', id: 'guardar-texto', disabled: !T.puede || !!T.trabajando, onclick: () => a.guardarTexto(leer()) }, 'Guardar el texto'), ' ',
    h('button', { type: 'button', id: 'restaurar-texto', disabled: !T.puede || !!T.trabajando, onclick: () => a.restaurarTexto() }, 'Volver al texto de partida de esta etapa'), ' ', h('span', { id: 'mensaje-texto', 'aria-live': 'polite' }, T.mensaje || '')));
  c.append(caja);
}
