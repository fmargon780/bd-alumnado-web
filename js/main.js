/* El arranque de la app: carpetas → quién eres → buscador. Una sola pantalla a la vez, según la dirección (#/, #/alumno/<id>, #/ajustes, #/que-tomo). */
const TIEMPO_CARPETA_MS = 10000;

export async function iniciar({ cargar, version, documento }) {
  const [dom, carp, centro, alum, entrar, appc, reglaBuscar, pBuscar, pFicha, pCarpetas, pQuien, queTomo, pQueTomo, rTray, rAvisos, rNotas, rHist, rFamilia, rFicha, pFichaBase, pFichaHist, rComparar, dComparar, pComparar, rEscritura, gCambios, pEscribir, rListado, pListado] = await Promise.all([
    cargar('js/dom.js'), cargar('datos/carpetas.js'), cargar('datos/centro-de-datos.js'), cargar('datos/alumnado.js'), cargar('datos/entrar.js'),
    cargar('guardar/carpeta-app.js'), cargar('reglas/buscar.js'), cargar('pantallas/buscador.js'), cargar('pantallas/ficha.js'), cargar('pantallas/carpetas.js'), cargar('pantallas/quien.js'), cargar('datos/que-tomo.js'), cargar('pantallas/que-tomo.js'),
    cargar('reglas/trayectoria.js'), cargar('reglas/avisos.js'), cargar('reglas/notas.js'), cargar('reglas/historico.js'), cargar('reglas/familia.js'), cargar('reglas/ficha.js'), cargar('pantallas/ficha-base.js'), cargar('pantallas/ficha-historico.js'), cargar('reglas/comparar.js'), cargar('datos/comparar.js'), cargar('pantallas/comparar.js'), cargar('reglas/escritura.js'), cargar('guardar/cambios.js'), cargar('pantallas/ficha-escribir.js'), cargar('reglas/listado.js'), cargar('pantallas/listado.js')]);
  const [rOferta, rInforme, rDocEstado, rInfComparar, dDoc, gDoc, pdfInformes, pDoc, rInfAlumno, mDocumentos] = await Promise.all(['reglas/oferta.js', 'reglas/informe.js', 'reglas/documentos-estado.js', 'reglas/informe-comparar.js', 'datos/documentos.js', 'guardar/documentos.js', 'js/pdf-informes.js', 'pantallas/documentos.js', 'reglas/informes-alumno.js', 'js/documentos.js'].map(cargar));
  const [rPend, rTexto, rTutoria, rJuntos, dTutorias, pdfPendientes, mPend, pExtra, rPendComparar, rMatricula] = await Promise.all(['reglas/pendientes.js', 'reglas/pendientes-texto.js', 'reglas/tutoria.js', 'reglas/imprimir-juntos.js', 'datos/tutorias.js', 'js/pdf-pendientes.js', 'js/documentos-pendientes.js', 'pantallas/documentos-extra.js', 'reglas/pendientes-comparar.js', 'reglas/matricula-bach.js'].map(cargar));
  const [rEst, rEstGraf, rEstCat, rEstCur, rEstCons, rEstComp, pEst, pEstRes, mEst, expoEst] = await Promise.all(['reglas/estadisticas.js', 'reglas/estadisticas-grafico.js', 'reglas/estadisticas-catalogo.js', 'reglas/estadisticas-cursos.js', 'reglas/estadisticas-consultas.js', 'reglas/estadisticas-comparar.js', 'pantallas/estadisticas.js', 'pantallas/estadisticas-resultado.js', 'js/estadisticas.js', 'js/estadisticas-exportar.js'].map(cargar));
  const reglas = { trayectoria: rTray, avisos: rAvisos, notas: rNotas, historico: rHist, familia: rFamilia, oferta: rOferta };
  const $ = function (id) { return documento.getElementById(id); };
  $('version').textContent = 'Versión ' + version;
  const contenido = $('contenido');
  const estado = { carpetas: { centro: null, app: null }, permisos: {}, centro: null, alumnos: [], personas: [], quien: entrar.quienRecordado(), mensaje: '', sinQuien: false, queTomo: null, escritor: null, aviso: '', fichas: null, tutorias: null };

  const lectorDe = function (dir) { return { json: function (r) { return carp.leerJson(dir, r); }, bytes: function (r) { return carp.leerBytes(dir, r); } }; };
  const mostrar = function (f) { dom.vaciar(contenido); f(contenido); };

  async function cargarCarpetas() {
    for (const k of ['centro', 'app']) {
      estado.carpetas[k] = await carp.conTiempo(carp.carpetaRecordada(k), 3000).catch(function () { return null; });
      estado.permisos[k] = estado.carpetas[k] ? await carp.permisoDeCarpeta(estado.carpetas[k], k === 'app', false) : null;
    }
  }
  const carpetasListas = function () { return ['centro', 'app'].every(function (k) { return estado.carpetas[k] && estado.permisos[k] === 'granted'; }); };

  async function elegir(clave) {
    estado.mensaje = '';
    try {
      const d = await carp.elegirCarpeta(clave === 'app');
      if (!d) return;
      if (clave === 'centro' && !(await carp.existeFichero(d, 'indice.json'))) { estado.mensaje = 'Esa carpeta no tiene indice.json: no es «CENTRO DE DATOS». Señala otra.'; return await irA('#/ajustes', true); }
      estado.escritor = null; estado.carpetas[clave] = d; estado.permisos[clave] = await carp.permisoDeCarpeta(d, clave === 'app', true);
      await carp.recordarCarpeta(clave, d);
      if (clave === 'app') {
        const r = await carp.conTiempo(appc.prepararCarpetaApp(carp, d, estado.quien && estado.quien.nombre, version), TIEMPO_CARPETA_MS).catch(function () { return { estado: 'sin-permiso' }; });
        if (r.estado !== 'ok') estado.mensaje = 'No puedo escribir en la carpeta de la app. Comprueba que tienes permiso de edición sobre ella.';
      }
    } catch (e) { estado.mensaje = 'No he podido abrir esa carpeta.'; }
    await irA('#/ajustes', true);
  }
  async function darPermiso(clave) {
    estado.escritor = null; estado.permisos[clave] = await carp.permisoDeCarpeta(estado.carpetas[clave], clave === 'app', true);
    if (clave === 'app' && estado.permisos.app === 'granted') await appc.prepararCarpetaApp(carp, estado.carpetas.app, estado.quien && estado.quien.nombre, version);
    await irA('#/ajustes', true);
  }

  async function leerTodo() {
    estado.centro = null;
    try { estado.centro = await carp.conTiempo(centro.leerCentro(lectorDe(estado.carpetas.centro)), TIEMPO_CARPETA_MS); }
    catch (e) { estado.centro = { estado: 'no-contesta', mensaje: 'La carpeta del Centro de datos no contesta. Puede que Drive no esté abierto en este ordenador.' }; return; }
    if (estado.centro.estado !== 'ok') return;
    estado.alumnos = alum.aAlumnos(estado.centro);
    try { estado.personas = await carp.conTiempo(entrar.personasDelCentro(lectorDe(estado.carpetas.centro), estado.centro.indice), TIEMPO_CARPETA_MS); } catch (e) { estado.personas = []; }
    estado.queTomo = null; estado.fichas = null; estado.tutorias = null; estado.antiguosFichas = null;
  }

  function cabecera() {
    $('datos-de').textContent = estado.centro && estado.centro.estado === 'ok' ? 'Datos del Centro de datos de ' + centro.fechaLegible(estado.centro.hecho) + (estado.centro.alDia ? '' : ' (se está poniendo al día)') : '';
    $('quien').textContent = estado.quien ? estado.quien.nombre : '';
  }

  async function pintar() {
    const ruta = documento.location.hash || '#/';
    if (!carp.haySoporte()) return mostrar(function (c) { c.append(dom.h('div', { class: 'aviso', id: 'sin-soporte' }, 'Esta aplicación funciona en Chrome o Edge. Ábrela con uno de los dos.')); });
    if (ruta === '#/ajustes' || !carpetasListas()) {
      return mostrar(function (c) { pCarpetas.pintarCarpetas(c, { h: dom.h, carpetas: estado.carpetas, permisos: estado.permisos, mensaje: estado.mensaje, elegir: elegir, darPermiso: darPermiso,
        volver: carpetasListas() ? function () { irA('#/', true); } : null }); });
    }
    if (!estado.centro) { mostrar(function (c) { c.append(dom.h('p', { class: 'nota' }, 'Abriendo el Centro de datos…')); }); await leerTodo(); cabecera(); }
    if (estado.centro.estado !== 'ok') {
      return mostrar(function (c) { c.append(dom.h('div', { class: 'aviso', id: 'aviso-centro' }, estado.centro.mensaje), dom.h('p', {}, dom.h('button', { id: 'reintentar', onclick: function () { estado.centro = null; pintar(); } }, 'Volver a intentarlo'), ' ',
        dom.h('button', { id: 'elegir-otra', onclick: function () { irA('#/ajustes', true); } }, 'Elegir la carpeta'))); });
    }
    if (!estado.quien && !estado.sinQuien) {
      return mostrar(function (c) { pQuien.pintarQuien(c, estado.personas, function (p) { if (p) { estado.escritor = null; estado.quien = { id: p.id, nombre: p.nombre }; entrar.recordarQuien(p); } else estado.sinQuien = true; cabecera(); pintar(); }, dom.h); });
    }
    cabecera();
    const tomo = queTomo.filasDeQueTomo(estado.centro.indice);
    $('enlace-que-tomo').hidden = false; $('enlace-comparar').hidden = false;
    if (ruta === '#/que-tomo') return mostrar(function (c) { pQueTomo.pintarQueTomo(c, { h: dom.h, filas: tomo.filas, nuevos: tomo.nuevos, fechaLegible: centro.fechaLegible }); });
    if (ruta === '#/comparar') return mostrar(async function (c) { await compararConHoy(c); });
    if (ruta === '#/documentos') { await prepararEscritura(); return mostrar(function (c) { documentos.abrir(c); }); }
    if (ruta === '#/estadisticas') { await prepararEscritura(); estadisticas.olvidar(); return mostrar(function (c) { estadisticas.abrir(c); }); }
    if (ruta === '#/listados') { await prepararEscritura(); return mostrar(function (c) { abrirListado(c); }); }
    const m = /^#\/alumno\/(.+)$/.exec(ruta);
    if (m) { await prepararEscritura(); return mostrar(function (c) { abrirFicha(c, decodeURIComponent(m[1])); }); }
    mostrar(function (c) {
      if (!estado.centro.alDia) c.append(dom.h('div', { class: 'aviso' }, 'El Centro de datos se está poniendo al día: puede que falte algún alumno.'));
      if (tomo.nuevos) c.append(dom.h('div', { class: 'aviso', id: 'aviso-nuevos' }, 'El Centro de datos trae ' + (tomo.nuevos === 1 ? 'algo nuevo' : tomo.nuevos + ' cosas nuevas') + ' que aún no he decidido si tomar. ', dom.h('a', { href: '#/que-tomo' }, 'Verlo')));
      c.append(dom.h('p', { class: 'enlaces-portada', id: 'enlaces-portada' }, dom.h('a', { href: '#/listados' }, 'Listados'), ' ', dom.h('a', { href: '#/documentos' }, 'Documentos'), ' ', dom.h('a', { href: '#/estadisticas' }, 'Estadísticas')));
      pBuscar.pintarBuscador(c, { buscar: reglaBuscar.buscar, lineaDeResultado: reglaBuscar.lineaDeResultado, alumnos: estado.alumnos, h: dom.h, vaciar: dom.vaciar });
    });
  }

  /* Lo que se escribe (notas y marcas) se guarda en la carpeta de la app, un fichero por cambio. Se leen una vez al abrir la primera ficha; lo que escribe otra persona se ve al recargar la página. */
  async function prepararEscritura() {
    estado.aviso = '';
    if (!estado.quien || estado.permisos.app !== 'granted' || !estado.carpetas.app) return;
    if (!estado.escritor) estado.escritor = gCambios.crearEscritor({ fs: carp, dir: estado.carpetas.app, R: rEscritura, quien: estado.quien, curso: estado.centro.cursoDeLosActuales });
    if (estado.escritor.cargado()) return;
    try { await carp.conTiempo(estado.escritor.cargar(), TIEMPO_CARPETA_MS); } catch (e) { estado.escritor = null; estado.aviso = 'No he podido leer las notas guardadas en la carpeta de la app. Para no esconder lo que haya, de momento no se puede escribir.'; }
  }
  function escribirDe() {
    const e = estado.escritor, puede = !!e;
    const sin = { motivo: estado.aviso || (!estado.quien ? 'Entraste sin nombre: para escribir, recarga la página y elige tu nombre.' : 'Para escribir hace falta señalar la carpeta de la app en este ordenador.'), enlace: estado.aviso || !estado.quien ? null : { texto: 'Señalar la carpeta de la app', href: '#/ajustes' } };
    return Object.assign({ puede: puede, quien: estado.quien, aviso: puede && e.ilegibles() ? 'Hay ' + e.ilegibles() + ' fichero(s) de cambios que no se han podido leer; puede que falte alguna nota o marca.' : '', fecha: rEscritura.fechaMadrid, confirmar: (t) => documento.defaultView.confirm(t), etiquetas: rEscritura.ETIQUETAS_MARCA,
      estado: (id) => (puede ? e.estadoDe(id) : rEscritura.estadoDe(null, id)) }, puede ? {} : sin);
  }

  /* La ficha: se monta con las reglas y se dibuja. La situación familiar se pide al fichero reservado y no se guarda: el aviso de custodia (solo un sí o no) al abrir la ficha, el detalle al abrir el apartado. */
  function abrirFicha(c, id) {
    const r = alum.registroDe(estado.centro, id);
    const ficha = r ? rFicha.componerFicha(r.registro, { antiguo: r.antiguo && !r.baja, anoCurso: rFicha.anoDeCurso(estado.centro.cursoDeLosActuales), avisos: estado.centro.avisos }, reglas) : null;
    const pedir = async function () { return centro.leerReservado(lectorDe(estado.carpetas.centro), estado.centro.indice, id); };
    const E = escribirDe(), el = ficha && !ficha.antiguo ? Object.assign({}, E, { estado: () => E.estado(id), anadir: (t) => estado.escritor.anadirNota(id, t), corregir: (n, t) => estado.escritor.corregirNota(id, n, t), borrar: (n) => estado.escritor.borrarNota(id, n), marca: (campo, v) => estado.escritor.marca(id, campo, v) }) : null;
    pFicha.pintarFicha(c, ficha, { h: dom.h, informesDe: function (f) { return rInfAlumno.informesDeAlumno({ curso: f.curso, nPendientes: f.notas.pendientes.n }).map(function (i) { return Object.assign({}, i, { hacer: function () { return documentos.hojaDeAlumno(i.clave, f.id); } }); }); }, abrirInforme: function (i) { return abrirInformeDeAlumno(i, ficha); }, escritura: pEscribir, escribir: el, base: pFichaBase, hist: pFichaHist,
      pedirSituacion: async function () { const x = await pedir(); return x.estado === 'ok' ? rFamilia.situacionDe(x.registro, x.faltanColumnas, ficha.domicilio, '') : { hayFichero: false }; },
      avisoCustodia: async function () { const x = await pedir(); return x.estado === 'ok' && !!x.registro && x.registro.datos && x.registro.datos.avisoCustodia === true; },
      copiar: async function (texto) {
        try { await documento.defaultView.navigator.clipboard.writeText(texto); return true; } catch (e) { /* sin permiso: se prueba con una casilla escondida */ }
        const ta = documento.createElement('textarea'); ta.value = texto; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        documento.body.append(ta); ta.select(); let ok = false; try { ok = documento.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); return ok; } });
  }

  /* «Abrir» un informe de un alumno: se hace al momento y se abre para imprimir; no se guarda nada en la carpeta. Cada informe sabe hacerse (`hacer(ficha)` → { bytes }). */
  async function abrirInformeDeAlumno(i, f) {
    const r = await i.hacer(f), w = documento.defaultView, url = w.URL.createObjectURL(new Blob([r.bytes], { type: 'application/pdf' }));
    w.open(url, '_blank');
  }

  /* Las fichas de todo el alumnado de este curso, montadas una vez y guardadas hasta que se vuelve a leer el Centro de datos (las usan el listado, los documentos y las estadísticas). */
  function fichasDelCentro() {
    if (!estado.fichas) { const ctx = { antiguo: false, anoCurso: rFicha.anoDeCurso(estado.centro.cursoDeLosActuales), avisos: estado.centro.avisos }; estado.fichas = estado.centro.actuales.map(function (reg) { return rFicha.componerFicha(reg, ctx, reglas); }); }
    return estado.fichas;
  }
  /* «Documentos»: los informes por unidad. Volver a leer el Centro de datos deja la app como estaba si no se puede. */
  async function releerCentro() {
    const antes = { centro: estado.centro, alumnos: estado.alumnos, personas: estado.personas, fichas: estado.fichas, queTomo: estado.queTomo };
    await leerTodo();
    if (estado.centro && estado.centro.estado === 'ok') return true;
    Object.assign(estado, antes); return false;
  }
  /* Los tutores de cada unidad (conjunto `tutorias` del Centro de datos): se leen una vez y se guardan hasta que se vuelve a leer el Centro de datos. */
  async function tutoriasDelCentro() { if (!estado.tutorias) estado.tutorias = await carp.conTiempo(dTutorias.leerTutorias(lectorDe(estado.carpetas.centro), estado.centro.indice), TIEMPO_CARPETA_MS); return estado.tutorias; }
  const documentos = mDocumentos.crearDocumentos({ dom: dom, carp: carp, rInforme: rInforme, rOferta: rOferta, rMatricula: rMatricula, rEstado: rDocEstado, dDoc: dDoc, gDoc: gDoc, pdf: pdfInformes, pDoc: pDoc, documento: documento, version: version, estado: estado,
    rPend: rPend, rTexto: rTexto, rTutoria: rTutoria, rJuntos: rJuntos, pdfP: pdfPendientes, mPend: mPend, pExtra: pExtra, tutorias: tutoriasDelCentro,
    textoHojas: function () { return estado.escritor ? estado.escritor.textoHojas() : {}; }, guardarTexto: function (t) { return estado.escritor ? estado.escritor.guardarTextoHojas(t) : Promise.resolve({ ok: false, error: 'No se puede escribir.' }); },
    escritura: function () { const e = escribirDe(); return { puede: e.puede, motivo: e.puede ? '' : e.motivo }; },
    fichas: fichasDelCentro, registros: function () { return estado.centro.actuales; }, releer: releerCentro, ahora: function () { return new Date(); } });
  /* Las fichas de quienes ya no están (solo para los cursos anteriores de Estadísticas): se montan una vez y se guardan hasta volver a leer el Centro de datos. */
  function antiguosDelCentro() {
    if (!estado.antiguosFichas) { const ctx = { antiguo: true, anoCurso: rFicha.anoDeCurso(estado.centro.cursoDeLosActuales), avisos: estado.centro.avisos }; estado.antiguosFichas = estado.centro.antiguos.map(function (reg) { return rFicha.componerFicha(reg, ctx, reglas); }); }
    return estado.antiguosFichas;
  }
  /* «Estadísticas»: cuenta al alumnado de este curso (y, con pocos datos, el de cursos anteriores) con las tablas y consultas de la app de hoy; las consultas se guardan en la carpeta de la app. */
  const estadisticas = mEst.crearEstadisticas({ estado: estado, dom: dom, documento: documento, version: version, E: rEst, G: rEstGraf, C: rEstCat, K: rEstCur, Q: rEstCons, X: rEstComp, H: rHist, O: rOferta, expo: expoEst, pEst: pEst, pRes: pEstRes, carp: carp, dDoc: dDoc,
    fichas: fichasDelCentro, antiguos: antiguosDelCentro, tutorias: tutoriasDelCentro, anoDeCurso: rFicha.anoDeCurso, ahora: function () { return new Date(); }, motivoSinEscribir: function () { return escribirDe().motivo; } });
  const marcasDe = function (id) { return estado.escritor ? estado.escritor.estadoDe(id).marcas : null; };
  function filasListado() { return rListado.filasDeListado(fichasDelCentro().map(function (f) { return { ficha: f, marcas: marcasDe(f.id) }; })); }

  /* «Listados»: las filas salen de las fichas y de las marcas de Jefatura; lo que esta app aún no sabe (DIV y «Matrícula no cuadra») sale apagado y dice por qué. */
  function abrirListado(c) {
    const apagados = Object.assign({}, rListado.APAGADOS_FIJOS);
    if (!estado.escritor) { const motivo = estado.aviso || 'Hace falta tu nombre y la carpeta de la app'; Object.keys(rListado.APAGADOS_MARCAS).forEach(function (k) { apagados[k] = motivo; }); }
    pListado.pintarListado(c, { h: dom.h, vaciar: dom.vaciar, R: rListado, filas: filasListado(), apagados: apagados });
  }

  /* Comparar con la app de hoy: monta la ficha de cada alumno de este curso y cuenta cuántos tienen un valor distinto del de ALUMNADO-BD.json, y deja ver cuáles (solo en pantalla). */
  async function compararConHoy(c) {
    c.append(dom.h('p', { class: 'nota' }, 'Comparando…'));
    const hoy = await dComparar.leerAlumnadoDeHoy(lectorDe(estado.carpetas.centro), estado.centro.indice);
    if (documento.location.hash !== '#/comparar') return;
    dom.vaciar(c);
    const todas = hoy.estado === 'ok' ? estado.centro.actuales.map(function (reg) {
      const f = rFicha.componerFicha(reg, { antiguo: false, anoCurso: rFicha.anoDeCurso(estado.centro.cursoDeLosActuales), avisos: [] }, reglas);
      return { id: reg.id, nombre: f.nombre, curso: f.curso, unidad: f.basicos && f.basicos.unidad, sinExpediente: (f.avisos || []).some(function (a) { return a.aviso === 'Hace falta su expediente de Secundaria'; }), datos: rComparar.datosDeFicha(f) };
    }) : [];
    const nuevas = todas.filter(function (x) { return x.datos; });
    const bajas = estado.centro.actuales.filter(function (reg) { return reg.matriculado === false; }).map(function (reg) { return reg.id; });
    const nombres = {}; (hoy.alumnos || []).forEach((a) => { nombres[String(a.idEscolar)] = (a.datos && a.datos.alumno) || ''; }); todas.forEach((x) => { nombres[String(x.id)] = x.nombre; });
    const r = hoy.estado === 'ok' ? rComparar.compararConHoy(nuevas, hoy.alumnos, bajas) : null;
    if (r) r.listado = rListado.compararListado(filasListado(), hoy.alumnos);
    if (r) { const inf = await documentos.paraComparar(); r.informes = inf && !inf.sinOferta ? rInfComparar.compararInformes(inf.alumnos, hoy.alumnos) : { sinDatos: inf ? 'Falta OFERTA.json en la carpeta de la app.' : 'Hace falta señalar la carpeta de la app.' }; if (documento.location.hash !== '#/comparar') return; }
    if (r) r.pendientes = rPendComparar.compararPendientes(fichasDelCentro().map(function (f, i) { const reg = estado.centro.actuales[i]; return !f.antiguo && f.notas && reg && reg.matriculado !== false ? { id: f.id, curso: f.curso, unidad: f.basicos.unidad, n: f.notas.pendientes.n, deMatricula: rNotas.cuantasDeMatricula(reg.datos || {}, rOferta.anterioresDeMatricula((reg.datos || {}).materias, (reg.datos || {}).curso)) } : null; }).filter(Boolean), hoy.alumnos);
    if (r) r.consultas = await estadisticas.paraComparar(hoy.alumnos).catch(function () { return null; });
    pComparar.pintarComparar(c, { h: dom.h, estado: hoy.estado, r: r, nombres: nombres, fechaLegible: centro.fechaLegible, generado: hoy.generado });
  }

  async function irA(hash, forzar) { if (documento.location.hash === hash && !forzar) return; if (documento.location.hash !== hash) documento.location.hash = hash; else await pintar(); }
  documento.defaultView.addEventListener('hashchange', function () { pintar(); });
  await cargarCarpetas();
  await pintar();
}
