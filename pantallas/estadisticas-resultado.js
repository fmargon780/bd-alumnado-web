/* El resultado de Estadísticas: la tabla (cada cifra se puede pulsar y abre la lista de esos alumnos), el gráfico y los botones de PDF y Excel. Solo dibuja: la cuenta es de reglas/estadisticas.js y el gráfico, de
   reglas/estadisticas-grafico.js; lo que se hace al pulsar lo hace el controlador (`V`, js/estadisticas.js). Sin teléfonos ni situación familiar: solo salen datos del catálogo.
   `V`: { h, vaciar, E, G, s, abrirCelda(k, j), cambiar(f), pintarResultadoSolo(), exportar(tipo, forzar) }. */
export function pintarResultado(z, V) {
  const { h, E } = V, s = V.s, res = s.res, d = s.def;
  if (!res) return;
  if (res.columnaDemasiada) { z.append(h('div', { class: 'aviso', id: 'est-demasiadas' }, 'Ese dato tiene ' + res.columnaDemasiada + ' valores distintos: demasiados para ponerlos en columnas (como mucho ' + E.MAX_COLUMNAS + '). Elige otro dato, o ponlo en las filas.')); return; }
  if (!res.calculos.length) { z.append(h('p', { class: 'nota', id: 'est-sin-calculos' }, 'Añade un cálculo para ver la tabla.')); return; }
  const m = E.matriz(s.P, d, res), nc = res.calculos.length;
  const resumen = s.conjunto === 'materias' ? res.incluidos + (res.incluidos === 1 ? ' fila' : ' filas') + ' de ' + res.alumnosDistintos + (res.alumnosDistintos === 1 ? ' alumno' : ' alumnos') : res.incluidos + (res.incluidos === 1 ? ' alumno' : ' alumnos') + ' incluidos';
  const celda = (v, k, j) => (v.v === null || v.v === undefined || v.v === 'sin dato' ? h('td', { class: 'num' }, v.texto) : h('td', { class: 'num' }, h('button', { type: 'button', class: 'cifra-est', 'data-fila': k, 'data-celda': j, title: 'Ver estos alumnos', onclick: () => V.abrirCelda(k, j) }, v.texto)));
  const cabeza = [m.grupos ? h('tr', {}, h('th', { colspan: m.nf }, ''), m.grupos.map((g) => h('th', { colspan: g.span, class: 'centro' }, g.texto))) : null, h('tr', {}, m.titulos.map((t, j) => h('th', { class: j < m.nf ? '' : 'num' }, t)))];
  const cuerpo = m.cuerpo.map((f, k) => h('tr', { class: f.tipo === 'hoja' ? '' : 'est-' + f.tipo, 'data-fila': k }, f.tipo === 'hoja' ? f.etiquetas.map((e) => h('td', {}, e)) : [].concat(f.etiquetas.slice(0, f.desde).map(() => h('td', {}, '')), [h('td', { colspan: m.nf - f.desde }, f.etiquetas[f.desde])]), f.valores.map((v, j) => celda(v, k, j))));
  z.append(h('p', { id: 'est-resumen', class: 'nota' }, resumen + (res.hayLista ? '. Un alumno cuenta en cada valor de una lista: los totales pueden sumar más que el número de alumnos.' : '.') + ' Pulsa una cifra para ver esos alumnos.'),
    h('div', { class: 'est-tabla-caja' }, h('table', { class: 'tabla est-tabla', id: 'est-tabla' }, h('thead', {}, cabeza), h('tbody', {}, cuerpo))),
    h('div', { class: 'fila-dos', id: 'est-botones' }, h('button', { id: 'est-ver-grafico', type: 'button', onclick: () => { s.grafico = !s.grafico; V.pintarResultadoSolo(); } }, s.grafico ? 'Quitar el gráfico' : 'Gráfico'),
      h('button', { id: 'est-pdf', type: 'button', disabled: s.exportando, onclick: () => V.exportar('pdf', false) }, 'PDF'), h('button', { id: 'est-excel', type: 'button', disabled: s.exportando, onclick: () => V.exportar('excel', false) }, 'Excel')),
    h('div', { id: 'est-avisos' }, s.avisoExportar ? h('div', { class: s.avisoExportar.ancho ? 'aviso' : 'error', id: 'est-aviso-exportar' }, s.avisoExportar.texto, ' ',
      s.avisoExportar.ancho ? [h('button', { id: 'est-pdf-igual', type: 'button', onclick: () => V.exportar('pdf', true) }, 'Descargar igualmente'), ' ', h('button', { type: 'button', onclick: () => { s.avisoExportar = null; V.pintarResultadoSolo(); } }, 'Cancelar')] : null) : null));
  if (s.grafico) {
    const g = V.G.grafico(res, d.grafico), opciones = (l, sel) => l.map(([v, t]) => h('option', { value: v, selected: v === sel }, t));
    z.append(h('div', { id: 'est-grafico', class: 'caja' }, h('div', { class: 'fila-dos' },
      h('label', {}, 'Tipo ', h('select', { id: 'est-graf-tipo', onchange: (e) => V.cambiar((x) => { x.def.grafico.tipo = e.target.value; x.grafico = true; }) }, opciones([['barras', 'Barras'], ['sectores', 'Sectores']], d.grafico.tipo))),
      h('label', {}, 'Cifra ', h('select', { id: 'est-graf-calculo', onchange: (e) => V.cambiar((x) => { x.def.grafico.calculo = Number(e.target.value); x.grafico = true; }) }, opciones(res.calculos.map((c, i) => [i, c.etiqueta]), d.grafico.calculo))),
      h('label', {}, h('input', { id: 'est-graf-pdf', type: 'checkbox', checked: d.grafico.enPdf, onchange: (e) => { d.grafico.enPdf = e.target.checked; } }), ' Ponerlo en el PDF')),
      g.aviso ? h('p', { class: 'nota', id: 'est-graf-aviso' }, g.aviso) : [g.nota ? h('p', { class: 'nota', id: 'est-graf-nota' }, g.nota) : null, h('div', { id: 'est-graf-dibujo', class: 'est-dibujo' }, V.svgEnElemento(g.svg))]));
  }
  if (s.abierta) {
    const c = E.alumnosDeCelda(s.P, d, res, s.abierta.k, s.abierta.j), conValor = !!c.valores, varios = s.cursos.length > 1 && s.conjunto === 'alumnado';
    const alumnos = c.ids.map((i, q) => ({ a: s.P.alumnos[i], v: conValor ? c.valores[q] : '' })).sort((x, y) => String(x.a.u).localeCompare(String(y.a.u), 'es', { numeric: true }) || String(x.a.n).localeCompare(String(y.a.n), 'es'));
    z.append(h('div', { id: 'est-lista', class: 'caja' }, h('h3', { id: 'est-lista-titulo' }, E.tituloCelda(s.P, d, c) + ': ' + alumnos.length + (alumnos.length === 1 ? ' fila' : ' filas')),
      h('table', { class: 'tabla', id: 'est-lista-tabla' }, h('thead', {}, h('tr', {}, ['Alumno', 'Unidad'].concat(varios ? ['Curso escolar'] : []).concat(conValor ? [c.calculo.etiqueta] : []).map((t) => h('th', {}, t)))),
        h('tbody', {}, alumnos.map((x) => h('tr', {}, h('td', {}, /^id:/.test(x.a.k) ? h('a', { href: '#/alumno/' + encodeURIComponent(x.a.k.slice(3)) }, x.a.n) : x.a.n), h('td', {}, x.a.u || '—'), varios ? h('td', {}, x.a.c) : null, conValor ? h('td', {}, x.v) : null)))),
      h('p', {}, h('button', { id: 'est-lista-cerrar', type: 'button', onclick: () => { s.abierta = null; V.pintarResultadoSolo(); } }, 'Cerrar la lista'))));
  }
}
