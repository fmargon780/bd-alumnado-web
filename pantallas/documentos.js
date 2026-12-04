/* La pantalla «Documentos»: una fila por documento (los informes por unidad de la ESO y de Bachillerato, la relación de pendientes de cada etapa y las hojas de «enterado» y de seguimiento mensual), con cuántas unidades están al día, cuáles faltan y cuáles han cambiado, y un botón para hacer lo que falta.
   No calcula nada: dibuja lo que le da quien la llama (`v`, lo monta js/documentos.js) y avisa de lo que se pulsa (`v.acciones`). Se vuelve a dibujar entera cada vez que cambia algo. */
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

export function pintarDocumentos(c, v) {
  const { h } = v, a = v.acciones;
  c.append(h('p', { class: 'volver' }, h('a', { href: '#/' }, '← Volver al buscador')), h('h2', {}, 'Documentos'));
  if (v.estado !== 'ok') { c.append(h('div', { class: 'aviso', id: 'aviso-documentos' }, v.mensaje || 'Cargando…')); return; }
  if (v.errores) c.append(h('div', { class: 'aviso', id: 'error-documentos' }, v.errores));
  if (!v.membrete) c.append(h('div', { class: 'aviso', id: 'aviso-membrete' }, 'Falta el membrete: deja una imagen llamada MEMBRETE (png o jpg) en la carpeta «BD ALUMNADO». Mientras tanto, los informes salen sin él.'));
  if (v.oferta === 'sin-fichero') c.append(h('div', { class: 'aviso', id: 'aviso-oferta' }, 'Falta OFERTA.json en la carpeta «BD ALUMNADO»: las columnas de materias (OPT, EXENTO FR, REL/At., ITINERARIO, MODALIDAD y OPTATIVAS) salen vacías.'));
  else if (v.oferta === 'error') c.append(h('div', { class: 'aviso', id: 'aviso-oferta' }, 'No he podido leer OFERTA.json: las columnas de materias salen vacías.'));
  if (v.arriba) v.arriba(c);
  c.append(h('p', {}, h('button', { type: 'button', class: 'principal', id: 'generar-falta', disabled: v.trabajando || !v.porHacer, onclick: () => a.generar() }, 'Generar lo que falta (' + v.porHacer + ')'), ' ',
    h('span', { id: 'progreso', 'aria-live': 'polite' }, v.trabajando || '')));
  if (v.sinTutor) c.append(h('div', { class: 'aviso', id: 'aviso-sin-tutor' }, v.sinTutor));
  v.filas.forEach((f) => {
    const r = f.resumen;
    const res = [plural(r.alDia, 'unidad al día', 'unidades al día'), r.falta + ' falta' + (r.falta === 1 ? '' : 'n'), r.cambiado + ' ' + (r.cambiado === 1 ? 'ha cambiado' : 'han cambiado')].join(' · ');
    const cuerpo = f.abierta ? h('table', { class: 'tabla', 'data-unidades': f.etapa }, h('thead', {}, h('tr', {}, ['Unidad', 'Alumnos', 'Estado', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, f.unidades.map((u) => h('tr', { 'data-unidad': u.unidad }, h('td', {}, u.unidad), h('td', {}, String(u.n)), h('td', { class: u.estado === 'Al día' ? '' : 'error' }, u.estado + (u.motivo ? ' (' + u.motivo + ')' : '')),
        h('td', {}, u.hayPdf ? h('button', { type: 'button', 'data-abrir': u.unidad, onclick: () => a.abrir(f.etapa, u.unidad) }, 'Abrir') : null))))) : null;
    c.append(h('div', { class: 'caja', 'data-documento': f.etapa }, h('h3', {}, h('span', { class: 'doc-titulo' }, f.titulo)), h('p', { class: 'doc-resumen' }, res),
      h('p', {}, h('button', { type: 'button', 'data-desplegar': f.etapa, onclick: () => a.alternar(f.etapa) }, f.abierta ? 'Ocultar unidades' : 'Ver unidades'), ' ',
        h('button', { type: 'button', 'data-regenerar': f.etapa, disabled: !!v.trabajando, onclick: () => a.regenerar(f.etapa) }, 'Volver a generar')), cuerpo));
  });
  if (v.abajo) v.abajo(c);
  const sin = v.avisos.filter((x) => !x.revisado);
  c.append(h('p', {}, h('button', { type: 'button', id: 'avisos-informes', onclick: () => a.alternarAvisos() }, 'Avisos de los informes: ' + sin.length)));
  if (v.avisosAbiertos) c.append(h('div', { class: 'caja', id: 'lista-avisos' }, sin.length ? sin.map((x) => h('p', { 'data-aviso': x.clave }, h('strong', {}, x.texto), ' — ' + x.detalle + ' ', h('button', { type: 'button', 'data-revisado': x.clave, onclick: () => a.revisado(x.clave) }, 'Revisado, no es error'))) : h('p', { class: 'campo' }, 'Ningún aviso.')));
}
