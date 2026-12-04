/* «Estadísticas»: lo que junta las reglas (la cuenta, el catálogo, los cursos, las consultas y el gráfico), la carpeta de la app y las pantallas. Recibe todo lo que necesita en `D` (lo trae js/main.js). Los datos salen de las fichas que
   ya monta la app (nada se lee de Séneca); lo propio (las consultas guardadas) va a la carpeta de la app con `guardar/cambios.js`, un fichero por cambio. Solo se ofrece lo que la app puede dar: sin OFERTA.json no hay religión ni optativas,
   sin tu nombre y la carpeta de la app no hay marcas de Jefatura, y sin tutorías no hay tutor de la unidad (se dice en pantalla). Ni en pantalla ni en PDF ni en Excel hay teléfonos ni situación familiar. */
const TIEMPO_MS = 10000;

export function crearEstadisticas(D) {
  const e = D.estado, E = D.E, C = D.C, K = D.K, Q = D.Q, R = { nivelDeTexto: D.H.nivelDeTexto, matriculada: D.O.matriculada };
  let base = null, V = null;
  const cache = {};
  const s = { conjunto: 'alumnado', cursos: [], cursoActual: '', cursosDisponibles: [], def: null, consultaId: '', P: null, res: null, d: null, abierta: null, grafico: false, mensaje: '', mensajeMal: false, sustituir: false, confirmaBorrar: false,
    puedeGuardar: false, puedeBorrar: false, motivoNoGuardar: '', avisosDatos: [], exportando: false, avisoExportar: null };
  const guardadas = () => (e.escritor ? e.escritor.consultas() : []);
  const lista = () => Q.lista(guardadas());
  const copia = (x) => JSON.parse(JSON.stringify(x));

  /* Lo que hace falta para contar este curso: las fichas, la oferta de materias, las marcas de Jefatura y los tutores. Se hace una vez y se guarda hasta volver a leer el Centro de datos. */
  async function cargarBase() {
    if (base) return base;
    const curso = e.centro.cursoDeLosActuales, ctx = { curso: curso, ano: D.anoDeCurso(curso), tutores: {} }, fichas = D.fichas(), regs = e.centro.actuales;
    const tut = await D.tutorias().catch(function () { return null; });
    if (tut && tut.estado === 'ok') tut.registros.forEach(function (r) { const d = r.datos || {}; if (d.unidad && d.tutorHoy) ctx.tutores[String(d.unidad)] = String(d.tutorHoy); });
    const of = e.carpetas.app && e.permisos.app === 'granted' ? await D.carp.conTiempo(D.dDoc.leerOferta(D.carp, e.carpetas.app), TIEMPO_MS).catch(function () { return { estado: 'error' }; }) : { estado: 'sin-carpeta' };
    const lineas = of.estado === 'ok' ? D.O.lineasDeOferta(of.filas) : null, op = { oferta: !!lineas, marcas: !!e.escritor, tutores: Object.keys(ctx.tutores).length > 0 };
    const entradas = [];
    fichas.forEach(function (f, i) {
      const reg = regs[i];
      if (!reg || f.antiguo || reg.matriculado === false) return;
      const col = lineas ? D.O.columnasDeAlumno((reg.datos || {}).materias, f.curso, lineas) : null;
      entradas.push({ ficha: f, registro: reg, marcas: e.escritor ? e.escritor.estadoDe(f.id).marcas : null, col: col ? function (n) { return col.valores[D.O.normal(n)] || []; } : null });
    });
    const fichasTodas = fichas.filter(function (f) { return !f.antiguo; }).concat(D.antiguos());
    const avisos = [];
    if (!op.oferta) avisos.push('Sin OFERTA.json en la carpeta de la app no se pueden contar la religión, la optativa, el francés ni las matemáticas de este curso: no se ofrecen.');
    if (!op.marcas) avisos.push('Sin tu nombre y la carpeta de la app no se pueden contar las marcas de Jefatura (conflictivo, bilingüe): no se ofrecen.');
    if (!op.tutores) avisos.push('El Centro de datos no trae los tutores de las unidades: no se ofrece «Tutor o tutora de la unidad».');
    base = { ctx: ctx, op: op, entradas: entradas, fichasTodas: fichasTodas, avisos: avisos };
    return base;
  }
  const datosDe = (conjunto, cursos) => { const k = conjunto + '|' + cursos.join(','); return cache[k] || (cache[k] = K.datosDe(C, { conjunto: conjunto, cursos: cursos, op: base.op, ctx: base.ctx, R: R, entradas: base.entradas, fichasTodas: base.fichasTodas })); };

  /* Una definición completa: cada cálculo con su dato y su valor (lo que se va armando en pantalla puede estar a medias). */
  function completar(P, soloVacios) {
    const d = s.def, primero = (f) => (P.lista.filter(f)[0] || {}).clave || '';
    const valores = (clave) => { const k = P.cat[clave], set = {}; if (!k) return []; P.alumnos.forEach(function (a) { E.etiquetas(k.c, a.v[k.i]).forEach(function (x) { set[x] = true; }); }); return Object.keys(set).sort(function (x, y) { return E.comparar(k.c, x, y); }); };
    d.conjunto = s.conjunto; d.filas = d.filas.filter(function (k, i) { return d.filas.indexOf(k) === i; }).slice(0, 8);
    if (!d.calculos.length) d.calculos.push({ tipo: 'alumnos', dato: '', valor: '', etiqueta: '' });
    d.calculos.forEach(function (c) {
      if (c.tipo === 'distintos' && s.conjunto !== 'materias') c.tipo = 'alumnos';
      if (c.tipo === 'alumnos' || c.tipo === 'distintos') { c.dato = ''; c.valor = ''; return; }
      const numero = c.tipo === 'media' || c.tipo === 'suma';
      if (soloVacios && c.dato) return;   // el primer paso solo arregla lo que se está armando en pantalla (sin dato); lo que ya no existe lo quita y lo dice `limpiarDefinicion`
      if (!P.cat[c.dato] || (numero && P.cat[c.dato].c.tipo !== 'numero')) { c.dato = primero(function (x) { return numero ? x.tipo === 'numero' : x.tipo === 'sino'; }); c.valor = ''; }
      if (numero) { c.valor = ''; return; }
      const v = valores(c.dato);
      if (v.indexOf(c.valor) === -1) c.valor = v.indexOf('Sí') !== -1 ? 'Sí' : (v[0] || '');
    });
  }
  function recalcular() {
    const d = datosDe(s.conjunto, s.conjunto === 'materias' ? [s.cursoActual] : s.cursos), P = E.preparar(d);
    s.def.conjunto = s.conjunto; completar(P, true);
    const l = E.limpiarDefinicion(P, s.def);
    s.def = l.def; s.d = d; s.P = P; completar(P, false);
    s.res = E.calcular(P, s.def);
    const nc = s.def.calculos.length;
    if (s.def.grafico.calculo >= nc) s.def.grafico.calculo = 0;
    if (l.quitados.length && !s.mensaje) { s.mensaje = 'Esta consulta usaba datos que esta app aún no ofrece (' + l.quitados.join(', ') + '): se han quitado.'; s.mensajeMal = false; }
    s.abierta = null;
    const actual = lista().filter(function (x) { return x.id === s.consultaId; })[0];
    s.puedeGuardar = !!e.escritor; s.motivoNoGuardar = e.escritor ? '' : (D.motivoSinEscribir ? D.motivoSinEscribir() : 'Para guardar consultas hace falta tu nombre y la carpeta de la app.');
    s.puedeBorrar = !!(e.escritor && actual && !actual.base && Q.motivoDeNoBorrar(guardadas(), actual.id, e.quien) === '');
  }
  function abrirConsulta(id) {
    const q = lista().filter(function (x) { return x.id === id; })[0];
    if (!q) return;
    s.consultaId = id; s.def = copia(q.definicion); s.conjunto = s.def.conjunto === 'materias' ? 'materias' : 'alumnado'; s.cursos = [s.cursoActual]; s.mensaje = ''; s.sustituir = false; s.confirmaBorrar = false; s.avisoExportar = null;
    recalcular();
  }
  const repintar = () => { if (V && V.pintarZonas) V.pintarZonas(); };

  V = {
    h: D.dom.h, vaciar: D.dom.vaciar, E: E, G: D.G, s: s, consultas: lista,
    cambiar: function (f) {
      f(s);
      if (s.cambiaConjunto) { const c = s.cambiaConjunto; delete s.cambiaConjunto; if (c !== s.conjunto) { s.conjunto = c; s.cursos = [s.cursoActual]; s.def = { conjunto: c, filas: [], columna: '', calculos: [{ tipo: c === 'materias' ? 'distintos' : 'alumnos', dato: '', valor: '', etiqueta: '' }], filtros: {}, orden: { columna: -1, sentido: 1 }, grafico: { calculo: 0, tipo: 'barras', enPdf: true } }; s.consultaId = ''; } }
      s.mensaje = s.sustituir ? s.mensaje : ''; s.avisoExportar = null;
      recalcular(); repintar();
    },
    abrir: function (id) { if (id) abrirConsulta(id); else { s.consultaId = ''; recalcular(); } repintar(); },
    guardar: async function (nombre, sustituir) {
      s.mensaje = ''; s.mensajeMal = true; s.sustituir = false;
      try {
        const plan = Q.planDeGuardado(guardadas(), nombre, sustituir, e.quien);
        if (!plan.ok) { s.mensaje = plan.motivo === 'existe-base' ? 'Ese nombre es el de una consulta que viene con el programa. Elige otro.' : plan.motivo === 'existe-ajena' ? 'Ya hay una consulta con ese nombre, de otra persona. Elige otro.' : 'Ya hay una consulta tuya con ese nombre.'; s.sustituir = plan.motivo === 'existe-propia'; }
        else {
          const def = Q.definicionValida(s.def, s.d.catalogo), r = await e.escritor.guardarConsulta(plan.nombre, def, plan.sustituye);
          if (r.ok) { s.consultaId = r.cambio.consultaId; s.mensaje = 'Guardada: «' + plan.nombre + '».'; s.mensajeMal = false; } else s.mensaje = 'No se ha guardado. ' + (r.error || '');
        }
      } catch (x) { s.mensaje = String(x.message || x); }
      recalcular(); repintar();
    },
    borrar: async function () {
      s.confirmaBorrar = false; s.mensaje = ''; s.mensajeMal = true;
      const id = s.consultaId, motivo = Q.motivoDeNoBorrar(guardadas(), id, e.quien);
      if (motivo) s.mensaje = motivo;
      else { const r = await e.escritor.borrarConsulta(id); if (r.ok) { s.consultaId = ''; s.mensaje = 'Borrada.'; s.mensajeMal = false; } else s.mensaje = 'No se ha podido borrar. ' + (r.error || ''); }
      recalcular(); repintar();
    },
    abrirCelda: function (k, j) { s.abierta = { k: k, j: j }; V.pintarResultadoSolo(); },
    svgEnElemento: function (svg) { const doc = new D.documento.defaultView.DOMParser().parseFromString(svg, 'image/svg+xml'); return D.documento.importNode(doc.documentElement, true); },
    pintarResultado: function (z) { D.pRes.pintarResultado(z, V); },
    exportar: async function (tipo, forzar) {
      if (s.exportando) return;
      s.exportando = true; s.avisoExportar = null; V.pintarResultadoSolo();
      const w = D.documento.defaultView, ahora = D.expo.fechaHora(D.ahora()), q = lista().filter(function (x) { return x.id === s.consultaId; })[0];
      const cursos = s.conjunto === 'materias' ? [s.cursoActual] : s.cursos.slice().sort(), m = E.matriz(s.P, s.def, s.res);
      const cab = { centro: '', titulo: q ? q.nombre : 'Estadística sin guardar', curso: cursos.join(', '), cuando: ahora.texto, incluye: E.textoFiltros(s.P, s.def) };
      try {
        await D.expo.cargarLibs(D.documento, D.version, tipo);
        const nombre = D.expo.nombreFichero(q ? q.nombre : 'sin guardar', cursos.join(', '), ahora.fecha, tipo === 'pdf' ? 'pdf' : 'xlsx');
        if (tipo === 'pdf') {
          const graf = s.grafico && s.def.grafico.enPdf ? D.G.grafico(s.res, s.def.grafico) : null, g = graf && graf.svg ? graf : null, imagen = g ? await D.expo.svgAImagen(D.documento, g) : null;
          const r = D.expo.hacerPdf({ J: w.jspdf.jsPDF, m: m, cab: cab, graf: g, imagen: imagen, forzar: forzar });
          if (r.aviso) s.avisoExportar = { ancho: true, texto: 'La tabla es muy ancha para una hoja: saldría con la letra muy pequeña.' };
          else D.expo.descargar(D.documento, r.bytes, nombre, 'application/pdf');
        } else D.expo.descargar(D.documento, (await D.expo.hacerExcel({ ExcelJS: w.ExcelJS, m: m, cab: cab, P: s.P, res: s.res, usados: E.clavesUsadas(s.P, s.def) })).bytes, nombre, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } catch (x) { s.avisoExportar = { texto: 'No he podido preparar el ' + (tipo === 'pdf' ? 'PDF' : 'Excel') + '. ' + (/^no ha cargado/.test(String(x.message)) ? 'No llega la biblioteca que lo hace. ' : '') + String(x.message || x) }; }
      s.exportando = false; V.pintarResultadoSolo();
    }
  };

  return {
    /* La pantalla, en `c`. Vuelve a abrirse como se dejó (la consulta, los filtros) mientras no se vuelva a leer el Centro de datos. */
    async abrir(c) {
      c.append(D.dom.h('p', { class: 'nota', id: 'est-preparando' }, 'Preparando las estadísticas…'));
      let b;
      try { b = await cargarBase(); } catch (x) { D.dom.vaciar(c); c.append(D.dom.h('p', { class: 'volver' }, D.dom.h('a', { href: '#/' }, '← Volver al buscador')), D.dom.h('div', { class: 'aviso', id: 'est-error' }, 'No he podido preparar las estadísticas. ' + String(x.message || x))); return; }
      if (D.documento.location.hash !== '#/estadisticas') return;
      D.dom.vaciar(c);
      s.cursoActual = b.ctx.curso; s.cursosDisponibles = K.cursosDisponibles(C, b.fichasTodas, b.ctx); s.avisosDatos = b.avisos;
      if (!s.def) { s.cursos = [s.cursoActual]; abrirConsulta(Q.DE_PARTIDA[0].id); } else { s.cursos = s.cursos.filter(function (x) { return s.cursosDisponibles.indexOf(x) !== -1; }); if (!s.cursos.length) s.cursos = [s.cursoActual]; recalcular(); }
      D.pEst.pintarEstadisticas(c, V);
    },
    /* Se vuelve a leer el Centro de datos: lo calculado ya no vale. */
    olvidar() { base = null; Object.keys(cache).forEach(function (k) { delete cache[k]; }); },
    /* Las cifras de las cuatro consultas de partida con esta app y con los alumnos de la app de hoy (`deHoy`: [{ idEscolar, datos }]), para «Comparar con la app de hoy». */
    async paraComparar(deHoy) {
      const b = await cargarBase(), nueva = K.datosDe(C, { conjunto: 'alumnado', cursos: [b.ctx.curso], op: b.op, ctx: b.ctx, R: R, entradas: b.entradas, fichasTodas: [] });
      const hoy = { catalogo: nueva.catalogo, conjunto: 'alumnado', existe: {}, alumnos: D.X.alumnosDeHoy(C, deHoy, nueva.catalogo, b.ctx, R) };
      return D.X.compararConsultas(E, Q.DE_PARTIDA, nueva, hoy);
    }
  };
}
