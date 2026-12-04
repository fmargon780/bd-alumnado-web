/* «Documentos»: lo que junta las reglas, la carpeta de la app y la pantalla para sacar los informes por unidad, las relaciones de pendientes y las hojas de «enterado» y de seguimiento, y para «Imprimir juntos». Recibe todo lo que
   necesita en `D` (lo trae js/main.js): las piezas, el estado de la app y cómo volver a leer el Centro de datos. Hace de a uno: genera el PDF, lo guarda, lo comprueba y apunta lo hecho, para que cerrar la página a media tanda no pierda nada.
   Cada documento tiene su `clave` (reglas/imprimir-juntos.js): 'ESO' y 'BACH' (informes por unidad), 'rel-ESO', 'rel-BACH', 'enterado' y 'seguimiento'. */
const TIEMPO_MS = 10000;

export function crearDocumentos(D) {
  const e = D.estado, DOCS = D.rJuntos.DOCUMENTOS, PD = D.mPend.crearPendientes(D), clavesDocs = DOCS.map((d) => d.clave);
  let datos = null, calculado = null, pend = null, contenedor = null, trabajando = '', errores = '', avisosAbiertos = false;
  const abiertas = {}, juntos = { abierto: false, sinDoc: {}, sinUnidad: {}, mensaje: '', enlace: null, plan: null }, texto = { abierto: false, etapa: 'ESO', borrador: {}, mensaje: '' };
  const curso = () => e.centro.cursoDeLosActuales;
  const dirApp = () => e.carpetas.app;
  const huellaMembrete = () => (datos && datos.membrete ? D.rInforme.huellaDe(datos.membrete.bytes.length + ':' + Array.prototype.join.call(datos.membrete.bytes.subarray(0, 4000), ',')) : '');
  const nombreInforme = (u) => D.rInforme.nombreDePdf(u);
  const defDe = (clave) => DOCS.filter((d) => d.clave === clave)[0];

  async function cargar() {
    const fs = D.carp, dir = dirApp();
    const [oferta, membrete, delCurso, repartoLeido] = await D.carp.conTiempo(Promise.all([D.dDoc.leerOferta(fs, dir), D.dDoc.leerMembrete(fs, dir), D.dDoc.leerDelCurso(fs, dir, curso()), D.dDoc.leerReparto(fs, dir)]), TIEMPO_MS);
    /* El reparto de Jefatura solo vale para su curso escolar: con otro, no se usa. */
    const reparto = repartoLeido.estado === 'ok' && D.rMatricula.cursoEscolarCorto(repartoLeido.cursoEscolar) !== D.rMatricula.cursoEscolarCorto(curso()) ? { estado: 'otro-curso' } : repartoLeido;
    datos = { oferta, reparto, membrete, nombres: delCurso.nombres, guardado: D.rEstado.estadoGuardado(delCurso.estado) };
  }

  /* Los alumnos de cada etapa con sus columnas de matrícula (de las materias del Centro de datos y de la oferta). */
  function alumnosPorEtapa() {
    const oferta = datos.oferta.estado === 'ok' ? D.rOferta.lineasDeOferta(datos.oferta.filas) : {}, regs = D.registros(), fichas = D.fichas(), por = { ESO: [], BACH: [] };
    fichas.forEach((f, i) => {
      const reg = regs[i], etapa = D.rInforme.etapaDeCurso(f.curso);
      if (!reg || f.antiguo || reg.matriculado === false || !etapa) return;
      const c = D.rOferta.columnasDeAlumno((reg.datos || {}).materias, f.curso, oferta);
      por[etapa].push({ ficha: f, cols: D.rOferta.textosDeColumnas(c), sinOferta: datos.oferta.estado === 'ok' ? c.sinOferta : [], matriculaSinReparto: false, materias: (reg.datos || {}).materias });
    });
    if (datos.oferta.estado === 'ok') ponerMatricula(por.BACH, oferta);
    return por;
  }
  /* La columna MATRÍCULA de Bachillerato (reglas/matricula-bach.js): la cuenta de la app de hoy con la oferta y, si lo hay y es de este curso, el reparto de Jefatura. */
  function ponerMatricula(lista, oferta) {
    const R = D.rMatricula, O = D.rOferta, ok = datos.reparto.estado === 'ok', r = R.matriculasDeBachillerato(lista.map((a) => ({ id: a.ficha.id, perfil: O.perfilDeMatricula(a.materias, a.ficha.curso, oferta) })), oferta, ok ? datos.reparto : null);
    lista.forEach((a) => { const m = r.porId[String(a.ficha.id)]; if (m) { a.cols.matricula = m.corto; a.matriculaSinReparto = m.sinReparto; } });
  }
  /* El nombre del PDF de una pieza de un documento. */
  const nombreDe = (clave, unidad) => (defDe(clave).tipo === 'informe' ? nombreInforme(unidad) : PD.nombre(clave, unidad, curso()));
  function calcular() {
    const por = alumnosPorEtapa(), res = {}, mem = huellaMembrete(), estados = (clave, unidades) => D.rEstado.estadoDeUnidades(unidades, clave, datos.guardado, datos.nombres, (u) => nombreDe(clave, u), mem);
    ['ESO', 'BACH'].forEach((et) => { const U = D.rInforme.unidadesDe(por[et], et, { reparto: datos.oferta.estado === 'ok' ? datos.reparto.estado : 'ok' }), est = estados(et, U.unidades); res[et] = { unidades: U.unidades, avisos: U.avisos, estados: est, resumen: D.rEstado.resumenDe(est) }; });
    pend = PD.calcular(D.textoHojas(), curso(), D.ahora());
    ['rel-ESO', 'rel-BACH', 'enterado', 'seguimiento'].forEach((clave) => { const est = estados(clave, pend.piezas[clave]); res[clave] = { unidades: pend.piezas[clave], avisos: [], estados: est, resumen: D.rEstado.resumenDe(est) }; });
    calculado = res;
  }
  const sinTutor = () => (pend && pend.sinTutor ? pend.sinTutor + (pend.sinTutor === 1 ? ' unidad sin tutor/a en Séneca' : ' unidades sin tutor/a en Séneca') + (pend.tutorias === 'ok' ? '' : ': el Centro de datos no trae las tutorías (o no he podido leerlas), así que la línea del tutor sale en blanco') + '.' : '');

  /* «Imprimir juntos»: qué unidad lleva qué documento ahora (para marcar y para el plan). */
  const porDocumento = () => { const p = {}; DOCS.forEach((d) => { p[d.clave] = d.tipo === 'informe' ? calculado[d.clave].unidades.map((u) => u.unidad) : PD.unidadesDe(d.clave); }); return p; };
  const unidadesJuntas = () => D.rJuntos.unidadesParaJuntar(porDocumento());
  function modeloJuntos() {
    const us = unidadesJuntas();
    return { abierto: juntos.abierto, docs: DOCS.map((d) => ({ clave: d.clave, titulo: d.titulo, marcado: !juntos.sinDoc[d.clave] })), unidades: us.map((u) => ({ unidad: u, marcada: !juntos.sinUnidad[u] })), todas: us.every((u) => !juntos.sinUnidad[u]),
      trabajando: trabajando.indexOf('Haciendo el PDF') === 0 ? trabajando : '', mensaje: juntos.mensaje, enlace: juntos.enlace, plan: juntos.plan };
  }
  function modeloTexto() {
    const w = D.escritura(), P = D.rTexto.plantillaDe(D.textoHojas()), partida = D.rTexto.plantillaDe({});
    return { abierto: texto.abierto, etapa: texto.etapa, puede: w.puede, motivo: w.motivo, mensaje: texto.mensaje, trabajando: trabajando, claves: D.rTexto.clavesDeEtapa(texto.etapa).map((k) => { const v = k in texto.borrador ? texto.borrador[k] : P[k]; return { clave: k, etiqueta: k.replace(/^BACH_/, '').replace(/_/g, ' ').toLowerCase(), valor: v, cambiado: v !== partida[k] }; }) };
  }

  function modelo() {
    const filas = clavesDocs.filter((c) => (c === 'BACH' || c === 'rel-BACH' ? calculado[c].unidades.length : true)).map((c) => {
      const k = calculado[c], d = defDe(c);
      return { etapa: c, titulo: d.titulo, resumen: k.resumen, abierta: !!abiertas[c], unidades: k.unidades.map((u, i) => ({ unidad: u.unidad, n: u.n, estado: k.estados[i].estado, motivo: k.estados[i].motivo, hayPdf: k.estados[i].estado !== 'Falta' })) };
    });
    const rev = datos.guardado.revisados, avisos = ['ESO', 'BACH'].flatMap((et) => calculado[et].avisos).map((a) => Object.assign({ revisado: rev.indexOf(a.clave) !== -1 }, a));
    return { h: D.dom.h, estado: 'ok', errores, membrete: !!datos.membrete, oferta: datos.oferta.estado, porHacer: filas.reduce((s, f) => s + f.resumen.porHacer, 0), trabajando, filas, avisos, avisosAbiertos, acciones, sinTutor: sinTutor(),
      arriba: (c) => D.pExtra.pintarJuntos(c, modeloJuntos(), D.dom.h, acciones), abajo: (c) => D.pExtra.pintarTexto(c, modeloTexto(), D.dom.h, acciones) };
  }
  function dibujar() {
    if (!contenedor || !contenedor.isConnected) return;
    D.dom.vaciar(contenedor);
    D.pDoc.pintarDocumentos(contenedor, datos ? modelo() : { h: D.dom.h, estado: 'cargando', mensaje: 'Abriendo la carpeta de la app…' });
  }
  const respirar = () => new Promise((ok) => setTimeout(ok, 0));
  async function guardarEstado() { const r = await D.gDoc.guardarEstado(D.carp, dirApp(), curso(), datos.guardado); if (!r.ok) throw new Error(r.error); }

  function librerias() {
    const g = globalThis;
    if (g.jspdf && g.jspdf.jsPDF && g.jspdf.jsPDF.API && g.jspdf.jsPDF.API.autoTable) return Promise.resolve();
    const poner = (src) => new Promise((ok, mal) => { const s = D.documento.createElement('script'); s.src = src + '?v=' + D.version; s.onload = ok; s.onerror = () => mal(new Error('No ha cargado la biblioteca de PDF.')); D.documento.head.append(s); });
    return poner('js/lib/jspdf.umd.min.js').then(() => poner('js/lib/jspdf.plugin.autotable.min.js'));
  }
  const hacerPdf = (clave, u, fecha) => (defDe(clave).tipo === 'informe' ? D.pdf.hacer({ datos: u, fecha, membrete: datos.membrete }) : PD.hacerPdf(clave, u.unidad, { membrete: datos.membrete }));

  /* Hace de una en una las piezas de `claves` (documentos) que faltan o han cambiado. */
  async function tanda(claves) {
    errores = '';
    try {
      datos.guardado.tanda = { etapas: claves }; await guardarEstado();
      const hacer = [];
      claves.forEach((c) => calculado[c].unidades.forEach((u, i) => { if (calculado[c].estados[i].estado !== 'Al día') hacer.push({ c, u }); }));
      await librerias();
      const fecha = D.pdf.fechaCorta(D.ahora());
      for (let i = 0; i < hacer.length; i++) {
        const { c, u } = hacer[i], nombre = nombreDe(c, u.unidad);
        trabajando = 'Haciendo los documentos… ' + (i + 1) + ' de ' + hacer.length; dibujar(); await respirar();
        const pdf = hacerPdf(c, u, fecha), r = await D.gDoc.guardarPdf(D.carp, dirApp(), curso(), nombre, pdf.bytes);
        if (!r.ok) throw new Error(r.error);
        datos.guardado.piezas[D.rEstado.claveDePieza(c, u.unidad)] = D.rEstado.piezaNueva(u, huellaMembrete(), D.ahora().toISOString());
        if (datos.nombres.indexOf(nombre) === -1) datos.nombres.push(nombre);
        await guardarEstado(); calcular();
      }
      datos.guardado.tanda = null; await guardarEstado();
    } catch (x) { errores = 'No he podido terminar: ' + (x && x.message ? x.message : 'error') + ' Lo hecho hasta aquí queda guardado; vuelve a pulsar el botón para seguir.'; }
    trabajando = ''; calcular(); dibujar();
  }

  /* Un solo PDF con lo marcado, en memoria: no se guarda en la carpeta ni cambia ningún estado. Dibuja cada documento con las mismas funciones que los PDF de uno en uno. */
  async function hacerJuntos() {
    const marcados = clavesDocs.filter((c) => !juntos.sinDoc[c]), plan = D.rJuntos.planDeJuntos(porDocumento(), marcados, unidadesJuntas().filter((u) => !juntos.sinUnidad[u]));
    juntos.mensaje = ''; juntos.enlace = null; juntos.plan = null;
    if (!plan.length) { juntos.mensaje = 'Marca al menos un documento y una unidad que lo lleve.'; dibujar(); return; }
    const t0 = Date.now();
    try {
      await librerias();
      const doc = new globalThis.jspdf.jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true }), fecha = D.pdf.fechaCorta(D.ahora()), o = { membrete: datos.membrete };
      let primero = true;
      for (let i = 0; i < plan.length; i++) {
        trabajando = 'Haciendo el PDF… unidad ' + (i + 1) + ' de ' + plan.length; dibujar(); await respirar();
        plan[i].docs.forEach((c) => {
          const d = defDe(c);
          if (d.tipo === 'informe') { if (!primero) doc.addPage(); D.pdf.dibujar(doc, { datos: calculado[c].unidades.filter((u) => u.unidad === plan[i].unidad)[0], fecha, membrete: datos.membrete }); }
          else PD.dibujar(doc, c, plan[i].unidad, o, !primero, d.tipo === 'relacion' ? plan[i].unidad : '');
          primero = false;
        });
      }
      const bytes = new Uint8Array(doc.output('arraybuffer')), w = D.documento.defaultView, url = w.URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), seg = (Date.now() - t0) / 1000;
      juntos.enlace = { href: url, nombre: 'IMPRIMIR JUNTOS.pdf' }; juntos.plan = plan.map((x) => ({ unidad: x.unidad, docs: x.docs.map((c) => defDe(c).titulo) }));
      juntos.mensaje = 'Hecho en ' + seg.toFixed(1).replace('.', ',') + ' s: ' + doc.internal.getNumberOfPages() + ' páginas de ' + plan.length + (plan.length === 1 ? ' unidad' : ' unidades') + '. Se abre la ventana de imprimir (si no, usa el enlace). No se ha guardado nada.';
      trabajando = ''; dibujar(); imprimir(url);
    } catch (x) { trabajando = ''; juntos.mensaje = 'No he podido hacer el PDF: ' + (x && x.message ? x.message : 'error') + '.'; dibujar(); }
  }
  /* Lo abre en un marco escondido y llama a imprimir; si el navegador no lo deja, queda el enlace. */
  function imprimir(url) {
    const doc = D.documento, f = doc.createElement('iframe'), antes = doc.getElementById('marco-imprimir');
    if (antes) antes.remove();
    f.setAttribute('id', 'marco-imprimir'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0';
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (x) { /* queda el enlace */ } };
    f.src = url; doc.body.append(f);
  }

  /* Guarda el texto de las hojas (lo que difiere del de partida) y vuelve a calcular: las hojas cuyo texto ha cambiado salen en «Ha cambiado». */
  async function guardarTextos(P) {
    const r = await D.guardarTexto(D.rTexto.diferenciasConPartida(P));
    if (!r.ok) { texto.mensaje = 'No he podido guardar: ' + r.error; return; }
    texto.borrador = {}; texto.mensaje = 'Guardado. Las hojas con texto nuevo salen en «Ha cambiado».'; calcular();
  }

  const acciones = {
    generar: () => { if (!trabajando) return tanda(clavesDocs.filter((c) => calculado[c].resumen.porHacer)); },
    /* «Volver a generar» lee antes el Centro de datos de nuevo; si no puede, se para y lo dice, sin rehacer nada. */
    async regenerar(clave) {
      if (trabajando) return;
      trabajando = 'Leyendo el Centro de datos…'; errores = ''; dibujar(); await respirar();
      let ok = false; try { ok = await D.releer(); } catch (x) { ok = false; }
      if (!ok) { trabajando = ''; errores = 'No he podido leer el Centro de datos de nuevo, así que no he rehecho nada.'; dibujar(); return; }
      await PD.cargar(true); trabajando = '';
      Object.keys(datos.guardado.piezas).filter((k) => k.indexOf(clave + '|') === 0).forEach((k) => { delete datos.guardado.piezas[k]; });
      calcular(); return tanda([clave]);
    },
    alternar(clave) { abiertas[clave] = !abiertas[clave]; dibujar(); },
    alternarAvisos() { avisosAbiertos = !avisosAbiertos; dibujar(); },
    async revisado(clave) { if (datos.guardado.revisados.indexOf(clave) === -1) datos.guardado.revisados.push(clave); try { await guardarEstado(); } catch (x) { errores = 'No he podido guardar que está revisado.'; } dibujar(); },
    async abrir(clave, unidad) {
      const nombre = nombreDe(clave, unidad);
      try {
        const bytes = await D.dDoc.leerPdf(D.carp, dirApp(), curso(), nombre), url = D.documento.defaultView.URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        if (!D.documento.defaultView.open(url, '_blank')) { errores = ''; const a = D.dom.h('a', { href: url, target: '_blank', download: nombre, id: 'enlace-pdf' }, 'Abrir ' + nombre); contenedor.append(a); }
      } catch (x) { errores = 'No he podido abrir ese PDF.'; dibujar(); }
    },
    alternarJuntos() { juntos.abierto = !juntos.abierto; juntos.mensaje = ''; dibujar(); },
    marcarDoc(clave, v) { juntos.sinDoc[clave] = !v; dibujar(); },
    marcarUnidad(unidad, v) { juntos.sinUnidad[unidad] = !v; dibujar(); },
    marcarTodas(v) { juntos.sinUnidad = {}; if (!v) unidadesJuntas().forEach((u) => { juntos.sinUnidad[u] = true; }); dibujar(); },
    hacerJuntos: () => { if (!trabajando) return hacerJuntos(); },
    alternarTexto() { texto.abierto = !texto.abierto; texto.mensaje = ''; dibujar(); },
    etapaTexto(etapa, valores) { Object.assign(texto.borrador, valores); texto.etapa = etapa === 'BACH' ? 'BACH' : 'ESO'; texto.mensaje = ''; dibujar(); },
    async guardarTexto(valores) {
      if (trabajando) return;
      const P = D.rTexto.plantillaDe(D.textoHojas()); Object.keys(valores).forEach((k) => { P[k] = valores[k]; });
      Object.keys(texto.borrador).forEach((k) => { if (!(k in valores)) P[k] = texto.borrador[k]; });
      await guardarTextos(P); dibujar();
    },
    async restaurarTexto() {
      if (trabajando) return;
      const P = D.rTexto.plantillaDe(D.textoHojas()), partida = D.rTexto.plantillaDe({}); D.rTexto.clavesDeEtapa(texto.etapa).forEach((k) => { P[k] = partida[k]; });
      await guardarTextos(P); dibujar();
    }
  };

  return {
    /* Abre la pantalla en `c`. Si se quedó una tanda a medias (se cerró la página), sigue sola. */
    async abrir(c) {
      contenedor = c; datos = null; trabajando = ''; errores = ''; juntos.mensaje = ''; juntos.enlace = null; juntos.plan = null; texto.mensaje = '';
      if (e.permisos.app !== 'granted' || !dirApp()) { D.pDoc.pintarDocumentos(c, { h: D.dom.h, estado: 'sin-carpeta', mensaje: 'Para sacar los documentos hace falta señalar la carpeta de la app («BD ALUMNADO») en este ordenador. Ve a «Carpetas».' }); return; }
      dibujar();
      try { await cargar(); await PD.cargar(); } catch (x) { D.dom.vaciar(c); D.pDoc.pintarDocumentos(c, { h: D.dom.h, estado: 'error', mensaje: 'No he podido leer la carpeta de la app.' }); return; }
      calcular(); dibujar();
      if (datos.guardado.tanda && datos.guardado.tanda.etapas.length) await tanda(datos.guardado.tanda.etapas.filter((c) => clavesDocs.indexOf(c) !== -1));
    },
    /* Lo que necesita «Comparar con la app de hoy»: los alumnos de los informes con sus columnas, o null si no se puede leer la carpeta de la app. */
    async paraComparar() {
      if (e.permisos.app !== 'granted' || !dirApp()) return null;
      try { await cargar(); } catch (x) { return null; }
      if (datos.oferta.estado !== 'ok') return { sinOferta: true, alumnos: [] };
      const por = alumnosPorEtapa(), oferta = D.rOferta.lineasDeOferta(datos.oferta.filas);
      return { sinOferta: false, alumnos: ['ESO', 'BACH'].flatMap((et) => por[et]).map((a) => ({ id: a.ficha.id, curso: a.ficha.curso, unidad: a.ficha.basicos.unidad, cols: a.cols, otraModalidad: D.rOferta.materiasDeOtraModalidad(a.materias, a.ficha.curso, oferta) })) };
    },
    /* La hoja de «enterado» o de seguimiento de UN alumno (desde su ficha): se hace al momento con lo de ahora y no se guarda nada. Devuelve { bytes }. */
    async hojaDeAlumno(tipo, id) {
      await librerias(); await PD.cargar(); PD.calcular(D.textoHojas(), curso(), D.ahora());
      let membrete = null; try { if (e.permisos.app === 'granted' && dirApp()) membrete = await D.dDoc.leerMembrete(D.carp, dirApp()); } catch (x) { membrete = null; }
      return PD.hojaDeAlumno(tipo, id, { membrete });
    }
  };
}
