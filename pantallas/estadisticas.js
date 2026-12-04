/* La pantalla de Estadísticas (la de la app de hoy, a todo el ancho): arriba las consultas guardadas, «Qué se cuenta» y «A quién se incluye»; después se elige qué va en filas y en columna, qué se calcula, los filtros,
   el orden y el gráfico; debajo sale la tabla (reglas/estadisticas.js). Solo dibuja: lo que se cambia lo cambia `V.cambiar(f)` (el controlador, js/estadisticas.js), que vuelve a calcular y a pintar la tabla.
   `V`: { h, vaciar, E, s (el estado), cambiar(f), consultas(), abrir(id), borrar(), guardar(nombre, sustituir), pintarResultado(zona) }. Las etiquetas y los cursos no se escriben aquí: salen del catálogo. */
const TIPOS = [['alumnos', 'Número de alumnos'], ['distintos', 'Alumnos distintos'], ['cumplen', 'Cuántos cumplen'], ['porcentaje', 'Porcentaje que cumple'], ['media', 'Media de un dato'], ['suma', 'Suma de un dato']];
const MAX_FILAS = 8;

export function pintarEstadisticas(c, V) {
  const { h, E } = V, s = V.s, zonas = { consultas: h('div', { id: 'est-consultas-zona', class: 'caja' }), cuenta: h('div', { id: 'est-cuenta-zona', class: 'caja' }), constructor: h('div', { id: 'est-constructor-zona', class: 'caja' }), resultado: h('div', { id: 'est-resultado-zona' }) };
  c.append(h('p', { class: 'volver' }, h('a', { href: '#/' }, '← Volver al buscador')), h('h2', { id: 'est-titulo' }, 'Estadísticas'), zonas.consultas, zonas.cuenta, zonas.constructor, zonas.resultado);
  const poner = (zona, ...hijos) => zona.append(...hijos.flat().filter((x) => x !== null && x !== undefined && x !== false));   // `append` del navegador escribiría «null»
  const opcionesDatos = (sel, filtro, vacio) => {   // los datos del catálogo, agrupados por apartado
    const grupos = {}; s.P.lista.filter(filtro || (() => true)).forEach((d) => { (grupos[d.apartado] = grupos[d.apartado] || []).push(d); });
    const sels = [vacio ? h('option', { value: '' }, vacio) : null].concat(Object.keys(grupos).map((g) => h('optgroup', { label: g }, grupos[g].map((d) => h('option', { value: d.clave, selected: d.clave === sel }, d.etiqueta)))));
    return sels;
  };
  const valoresDe = (clave) => { const k = s.P.cat[clave]; if (!k) return []; const set = {}; s.P.alumnos.forEach((a) => E.etiquetas(k.c, a.v[k.i]).forEach((e) => { set[e] = true; })); return Object.keys(set).sort((x, y) => E.comparar(k.c, x, y)); };
  const selector = (id, opciones, alCambiar, extra) => h('select', Object.assign({ id: id, onchange: (e) => alCambiar(e.target.value) }, extra || {}), opciones);

  function pintarConsultas() {
    V.vaciar(zonas.consultas);
    const l = V.consultas(), actual = l.filter((x) => x.id === s.consultaId)[0], nombre = h('input', { id: 'est-nombre', type: 'text', maxlength: 80, placeholder: 'Nombre para guardarla', value: actual && !actual.base ? actual.nombre : '' });
    const lista = h('select', { id: 'est-consulta', onchange: (e) => V.abrir(e.target.value) }, h('option', { value: '' }, s.consultaId ? '—' : 'Estadística sin guardar'),
      h('optgroup', { label: 'Vienen con el programa' }, l.filter((x) => x.base).map((x) => h('option', { value: x.id, selected: x.id === s.consultaId }, x.nombre))),
      l.some((x) => !x.base) ? h('optgroup', { label: 'Guardadas' }, l.filter((x) => !x.base).map((x) => h('option', { value: x.id, selected: x.id === s.consultaId }, x.nombre))) : null);
    poner(zonas.consultas, h('h3', {}, 'Consultas'), h('div', { class: 'fila-dos' }, h('label', {}, 'Abrir ', lista), nombre,
      h('button', { id: 'est-guardar', type: 'button', disabled: !s.puedeGuardar, onclick: () => V.guardar(nombre.value, false) }, 'Guardar'),
      h('button', { id: 'est-borrar', type: 'button', disabled: !s.puedeBorrar, onclick: () => V.cambiar((x) => { x.confirmaBorrar = true; }) }, 'Borrar')),
      s.confirmaBorrar ? h('p', { class: 'aviso', id: 'est-confirma-borrar' }, '¿Borrar «' + (actual ? actual.nombre : '') + '»? ', h('button', { id: 'est-borrar-si', type: 'button', onclick: () => V.borrar() }, 'Sí, borrarla'), ' ', h('button', { type: 'button', onclick: () => V.cambiar((x) => { x.confirmaBorrar = false; }) }, 'No')) : null,
      s.mensaje ? h('p', { id: 'est-mensaje', class: s.mensajeMal ? 'error' : 'nota' }, s.mensaje) : null,
      s.sustituir ? h('p', { class: 'aviso', id: 'est-sustituir' }, 'Ya hay una consulta tuya con ese nombre. ', h('button', { id: 'est-sustituir-si', type: 'button', onclick: () => V.guardar(nombre.value, true) }, 'Sustituirla'), ' ', h('button', { type: 'button', onclick: () => V.cambiar((x) => { x.sustituir = false; x.mensaje = ''; }) }, 'No')) : null,
      !s.puedeGuardar && s.motivoNoGuardar ? h('p', { class: 'nota', id: 'est-sin-escribir' }, s.motivoNoGuardar) : null);
  }
  function pintarCuenta() {
    V.vaciar(zonas.cuenta);
    const conjunto = h('select', { id: 'est-conjunto', onchange: (e) => V.cambiar((x) => { x.cambiaConjunto = e.target.value; }) },
      [['alumnado', 'Alumnado'], ['materias', 'Materias de cada alumno']].map(([v, t]) => h('option', { value: v, selected: v === s.conjunto }, t)));
    poner(zonas.cuenta, h('div', { class: 'fila-dos' }, h('label', {}, 'Qué se cuenta ', conjunto),
      s.conjunto === 'alumnado' ? h('fieldset', { id: 'est-cursos', class: 'est-cursos' }, h('legend', {}, 'A quién se incluye (curso escolar)'),
        s.cursosDisponibles.map((cu) => h('label', { class: 'marca-check' }, h('input', { type: 'checkbox', name: 'curso', value: cu, checked: s.cursos.indexOf(cu) !== -1, onchange: () => V.cambiar((x) => {
          const ok = Array.from(zonas.cuenta.querySelectorAll('input[name=curso]')).filter((i) => i.checked).map((i) => i.value); x.cursos = ok.length ? ok : [x.cursoActual]; }) }), ' ' + cu + (cu === s.cursoActual ? ' (este curso)' : ' (pocos datos)'))))
        : h('p', { class: 'nota', id: 'est-solo-este' }, 'Con «Materias de cada alumno» solo se cuenta este curso (' + s.cursoActual + ').')),
      s.avisosDatos.length ? s.avisosDatos.map((t, i) => h('p', { class: 'nota', id: 'est-aviso-datos-' + i }, t)) : null);
  }
  function pintarConstructor() {
    V.vaciar(zonas.constructor);
    const d = s.def, nc = d.calculos.length;
    const filas = h('div', { id: 'est-filas' }, d.filas.map((k, i) => h('span', { class: 'chip', 'data-fila': k }, s.P.cat[k].c.etiqueta + ' ', h('button', { type: 'button', class: 'quitar', title: 'Quitar', onclick: () => V.cambiar((x) => { x.def.filas.splice(i, 1); }) }, '×'))),
      d.filas.length < MAX_FILAS ? selector('est-add-fila', opcionesDatos('', (c) => d.filas.indexOf(c.clave) === -1, '＋ Añadir un dato a las filas'), (v) => { if (v) V.cambiar((x) => { x.def.filas.push(v); }); }) : null);
    const columna = selector('est-columna', opcionesDatos(d.columna, null, '— sin columnas —'), (v) => V.cambiar((x) => { x.def.columna = v; x.def.orden = { columna: -1, sentido: 1 }; }));
    const calculos = h('div', { id: 'est-calculos' }, d.calculos.map((cl, i) => {
      const poner = (campo) => (v) => V.cambiar((x) => { x.def.calculos[i][campo] = v; if (campo === 'tipo' || campo === 'dato') { x.def.calculos[i].valor = ''; x.def.calculos[i].etiqueta = ''; } });
      const numerico = cl.tipo === 'media' || cl.tipo === 'suma', conDato = cl.tipo !== 'alumnos' && cl.tipo !== 'distintos';
      return h('div', { class: 'fila-dos est-calculo', 'data-calculo': i },
        selector('est-calculo-tipo-' + i, TIPOS.filter(([t]) => t !== 'distintos' || s.conjunto === 'materias').map(([t, n]) => h('option', { value: t, selected: t === cl.tipo }, t === 'alumnos' && s.conjunto === 'materias' ? 'Número de filas' : n)), poner('tipo')),
        conDato ? selector('est-calculo-dato-' + i, opcionesDatos(cl.dato, (c) => !numerico || c.tipo === 'numero', '— elige un dato —'), poner('dato')) : null,
        (cl.tipo === 'cumplen' || cl.tipo === 'porcentaje') && cl.dato ? selector('est-calculo-valor-' + i, valoresDe(cl.dato).map((v) => h('option', { value: v, selected: v === cl.valor }, v)), poner('valor')) : null,
        h('input', { id: 'est-calculo-etiqueta-' + i, type: 'text', maxlength: 60, placeholder: s.res && s.res.calculos[i] ? s.res.calculos[i].etiqueta : 'Título', value: cl.etiqueta || '', onchange: (e) => poner('etiqueta')(e.target.value.trim()) }),
        nc > 1 ? h('button', { type: 'button', class: 'quitar', title: 'Quitar este cálculo', onclick: () => V.cambiar((x) => { x.def.calculos.splice(i, 1); x.def.orden = { columna: -1, sentido: 1 }; }) }, '×') : null);
    }), nc < 12 ? h('button', { id: 'est-add-calculo', type: 'button', onclick: () => V.cambiar((x) => { x.def.calculos.push({ tipo: 'alumnos', dato: '', valor: '', etiqueta: '' }); }) }, '＋ Otro cálculo') : null);
    const filtros = h('div', { id: 'est-filtros' }, Object.keys(d.filtros).map((k) => h('fieldset', { class: 'est-filtro', 'data-filtro': k }, h('legend', {}, s.P.cat[k].c.etiqueta + ' ', h('button', { type: 'button', class: 'quitar', title: 'Quitar este filtro', onclick: () => V.cambiar((x) => { delete x.def.filtros[k]; }) }, '×')),
      valoresDe(k).map((v) => h('label', { class: 'marca-check' }, h('input', { type: 'checkbox', value: v, checked: d.filtros[k].indexOf(v) !== -1, onchange: (e) => V.cambiar((x) => { const l = x.def.filtros[k]; if (e.target.checked) l.push(v); else l.splice(l.indexOf(v), 1); if (!l.length) delete x.def.filtros[k]; }) }), ' ' + v)))),
      selector('est-add-filtro', opcionesDatos('', (c) => !d.filtros[c.clave], '＋ Añadir un filtro'), (v) => { if (v) V.cambiar((x) => { x.def.filtros[v] = valoresDe(v).slice(0, 1); }); }));
    const cols = s.res ? s.res.columnas : [], nombresOrden = [h('option', { value: -1, selected: d.orden.columna < 0 }, 'Por las filas')];
    cols.forEach((cv, i) => (s.res.calculos || []).forEach((cl, j) => nombresOrden.push(h('option', { value: i * s.res.calculos.length + j, selected: d.orden.columna === i * s.res.calculos.length + j }, (cv === null ? (d.columna ? 'Total' : '') : cv) + (d.columna || cv !== null ? ' · ' : '') + cl.etiqueta))));
    const orden = h('div', { class: 'fila-dos' }, h('label', {}, 'Ordenar ', selector('est-orden', nombresOrden, (v) => V.cambiar((x) => { x.def.orden.columna = Number(v); }))),
      h('label', {}, selector('est-sentido', [[1, 'de menos a más'], [-1, 'de más a menos']].map(([v, t]) => h('option', { value: v, selected: v === d.orden.sentido }, t)), (v) => V.cambiar((x) => { x.def.orden.sentido = Number(v); }))));
    poner(zonas.constructor, h('h3', {}, 'La tabla'), h('p', {}, h('strong', {}, 'Filas '), filas), h('p', {}, h('strong', {}, 'Columnas '), columna), h('div', {}, h('strong', {}, 'Qué se calcula'), calculos), h('div', {}, h('strong', {}, 'Filtros'), filtros), orden);
  }
  V.pintarZonas = () => { pintarConsultas(); pintarCuenta(); pintarConstructor(); V.vaciar(zonas.resultado); V.pintarResultado(zonas.resultado); };
  V.pintarResultadoSolo = () => { V.vaciar(zonas.resultado); V.pintarResultado(zonas.resultado); };
  V.pintarConsultas = pintarConsultas;
  V.pintarZonas();
}
