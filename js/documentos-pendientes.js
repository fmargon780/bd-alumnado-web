/* Los documentos de pendientes de «Documentos»: junta las reglas (reglas/pendientes.js, reglas/pendientes-texto.js, reglas/tutoria.js), los datos de ahora y el dibujo (js/pdf-pendientes.js). Recibe lo que necesita en `D` (lo trae js/documentos.js).
   Guarda en memoria el último cálculo; no escribe nada. Las claves de los documentos: 'rel-ESO', 'rel-BACH' (un PDF por etapa; su «unidad» es la etapa), 'enterado' y 'seguimiento' (un PDF por unidad de ESO con alumnado con pendientes). */
export const RELACIONES = { 'rel-ESO': 'ESO', 'rel-BACH': 'BACH' };

export function crearPendientes(D) {
  const R = D.rPend, T = D.rTexto;
  let tut = null, calc = null;

  /* Los tutores de cada unidad (Centro de datos). `forzar`: volver a leerlos. Si no se pueden leer, `tut.estado` no es 'ok' y todas las unidades salen sin tutor. */
  async function cargar(forzar) { if (forzar || !tut) { try { tut = await D.tutorias(); } catch (e) { tut = { estado: 'error' }; } } return tut; }

  /* Los alumnos con sus materias pendientes (2º, 3º y 4º de ESO y 2º de Bachillerato), tal como los da la ficha; el sexo y los tutores legales, del registro del Centro de datos. */
  function alumnos() {
    const regs = D.registros(), fichas = D.fichas(), sal = [];
    fichas.forEach((f, i) => {
      const reg = regs[i], etapa = D.rInforme.etapaDeCurso(f.curso);
      if (!reg || f.antiguo || reg.matriculado === false || !etapa || !f.notas) return;
      const d = reg.datos || {};
      sal.push({ id: f.id, nombre: f.nombre, unidad: f.basicos.unidad, curso: D.rInforme.nivelDeGrupo(f.curso), pendientes: R.partirPendientes(f.notas.pendientes.texto, etapa === 'BACH'), sexo: R.generoDeSexo(d.sexo), tutoresLegales: R.tutoresLegalesDe(d.tutores) });
    });
    return sal;
  }
  const tutorDe = (hoy) => (tut && tut.estado === 'ok' ? D.rTutoria.tutorDeCadaUnidad(tut.registros, tut.hoy, hoy, (id) => (tut.sexoPorId || {})[id]) : () => null);

  /* Calcula las piezas de los cuatro documentos con lo de ahora. `editado`: el texto de las hojas que se ha cambiado; `curso`: «26-27»; `ahora`: la hora. Devuelve { piezas: { clave: [pieza] }, sinTutor, tutorias: estado }. */
  function calcular(editado, curso, ahora) {
    const hoy = D.rTutoria.hoyMadrid(ahora), Dp = R.datosDePendientes(alumnos(), tutorDe(hoy)), P = T.plantillaDe(editado);
    const ctx = { P, curso, fecha: T.fechaEnLetra(hoy), H: D.rInforme.huellaDe, nombreRelacion: R.nombrePdfRelacion, nombreHoja: R.nombrePdfHoja };
    const piezas = { 'rel-ESO': [], 'rel-BACH': [], enterado: [], seguimiento: [] };
    ['ESO', 'BACH'].forEach((et) => { const us = R.unidadesDeEtapa(Dp, et); if (us.length) piezas['rel-' + et].push(T.piezaDeRelacion(et, us, ctx)); });
    R.unidadesConHojas(Dp).forEach((u) => { piezas.enterado.push(T.piezaDeHoja(u, ctx, 'enterado')); piezas.seguimiento.push(T.piezaDeHoja(u, ctx, 'seguimiento')); });
    calc = { Dp, ctx, piezas };
    return { piezas, sinTutor: R.unidadesSinTutor(Dp), tutorias: tut ? tut.estado : 'sin-leer' };
  }
  const nombre = (clave, unidad, curso) => (RELACIONES[clave] ? R.nombrePdfRelacion(RELACIONES[clave], curso) : R.nombrePdfHoja(clave, unidad, curso));
  /* Las unidades que llevan cada documento, para «Imprimir juntos»: { unidad: etapa } según el documento. */
  const unidadesDe = (clave) => (RELACIONES[clave] ? R.unidadesDeEtapa(calc.Dp, RELACIONES[clave]).map((u) => u.unidad) : R.unidadesConHojas(calc.Dp).map((u) => u.unidad));

  /* Dibuja un documento en `doc`. `o`: { membrete, fecha (en letra, opcional: la de ahora si falta) }; `nueva`: empieza en hoja nueva; `soloUnidad`: de una relación, solo las páginas de esa unidad. Devuelve { sinMembrete }. */
  function dibujar(doc, clave, unidad, o, nueva, soloUnidad) {
    const ctx = Object.assign({}, calc.ctx, o.fecha ? { fecha: o.fecha } : {});
    if (RELACIONES[clave]) {
      const et = RELACIONES[clave], us = R.unidadesDeEtapa(calc.Dp, et).filter((u) => !soloUnidad || u.unidad === soloUnidad);
      return D.pdfP.dibujarRelacion(doc, T.modeloRelacion(et, us, ctx, R.paginarAlumnos), o, nueva);
    }
    const u = calc.Dp.unidades.filter((x) => x.unidad === unidad)[0];
    return D.pdfP.dibujarHoja(doc, T.modeloHojas(clave, u, ctx, !!o.membrete), o, nueva);
  }
  /* El PDF de una pieza, solo. */
  function hacerPdf(clave, unidad, o) {
    const ctx = Object.assign({}, calc.ctx, o.fecha ? { fecha: o.fecha } : {});
    if (RELACIONES[clave]) return D.pdfP.hacerRelacion(T.modeloRelacion(RELACIONES[clave], R.unidadesDeEtapa(calc.Dp, RELACIONES[clave]), ctx, R.paginarAlumnos), o);
    const u = calc.Dp.unidades.filter((x) => x.unidad === unidad)[0];
    return D.pdfP.hacerHoja(T.modeloHojas(clave, u, ctx, !!o.membrete), o);
  }
  /* La hoja de «enterado» o de seguimiento de UN alumno (desde su ficha): se hace al momento con lo de ahora y no se guarda. Devuelve { bytes }. */
  function hojaDeAlumno(tipo, id, o) {
    const Dp = calc.Dp, u = Dp.unidades.filter((x) => x.alumnos.some((a) => String(a.id) === String(id)))[0];
    if (!u || u.etapa !== 'ESO') throw new Error('Este alumno no tiene hoja de pendientes.');
    const solo = Object.assign({}, u, { alumnos: u.alumnos.filter((a) => String(a.id) === String(id)) }), ctx = Object.assign({}, calc.ctx, o.fecha ? { fecha: o.fecha } : {});
    return D.pdfP.hacerHoja(T.modeloHojas(tipo, solo, ctx, !!o.membrete), o);
  }
  return { cargar, calcular, nombre, unidadesDe, dibujar, hacerPdf, hojaDeAlumno, estadoTutorias: () => (tut ? tut.estado : 'sin-leer') };
}
