/* Monta la ficha de un alumno: junta lo que dan las demás reglas. Solo hace cuentas: recibe el registro de un alumno del Centro de datos y devuelve la ficha lista para dibujar.
   No importa nada: las demás reglas se le pasan en `R` ({ trayectoria, avisos, notas, historico, familia }, las trae `cargar`). Solo para mirar: nada de esto se escribe. */

/* 2026 para el curso escolar «26-27» (los noventa y tantos, como 1999 para «99-00»). */
export function anoDeCurso(cursoEscolar) {
  const m = /^(\d\d)-\d\d$/.exec(String(cursoEscolar || ''));
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  return n < 80 ? 2000 + n : 1900 + n;
}

const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());

/* Por qué ya no está este curso, a partir del estado de su matrícula: «Anulada» → «matrícula anulada este curso»; trasladado → «trasladado este curso»; otro valor o vacío, nada. */
export function motivoDeBaja(estado) {
  const t = texto(estado).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return /^anulad/.test(t) ? 'matrícula anulada este curso' : /^trasladad/.test(t) ? 'trasladado este curso' : '';
}

/* `registro`: { id, matriculado, datos }; `contexto`: { antiguo (bool), anoCurso (2026), avisos (los de la parte del Centro de datos), provinciaCentro }; `R`: las reglas.
   Devuelve { id, nombre, antiguo, motivoBaja (solo si es una baja de este curso), curso, basicos, tutores, trayectoria, historico, mh, notas, diversificacion, neae, matricula, avisos }. */
export function componerFicha(registro, contexto, R) {
  const d = registro.datos || {}, id = registro.id, anoCurso = contexto.anoCurso || 0;
  /* Quien este curso tiene la matrícula anulada o trasladada (`matriculado: false` en la parte de este curso) ya no es alumnado del centro: ficha de antiguo alumno, con el motivo. */
  const baja = !contexto.antiguo && registro.matriculado === false, antiguo = !!contexto.antiguo || baja;
  const nombre = texto(d.alumno) || [d.apellido1, d.apellido2].filter(Boolean).join(' ') + (d.nombre ? ', ' + d.nombre : '');
  const dom = { domicilio: d.domicilio, codigoPostal: d.codigoPostal, localidad: d.localidad, provincia: d.provincia };
  const deCentro = R.avisos.avisosDelCentro(contexto.avisos, id);
  const filas = Array.isArray(d.trayectoria) ? d.trayectoria : [];
  const historico = R.historico.historicoDeAlumno(filas, anoCurso, d.secundariaTrayectoria);
  const mh = antiguo ? {} : R.historico.materiasPorAno(d, anoCurso);
  if (antiguo) {
    return { id: id, nombre: nombre, antiguo: true, motivoBaja: baja ? motivoDeBaja(d.estadoMatricula) : '', basicos: { sexo: texto(d.sexo), id: String(id) }, tutores: R.familia.tutoresDe(d.tutores, false), historico: historico, mh: mh, avisos: deCentro, domicilio: dom };
  }
  const nivel = R.trayectoria.nivelDe(d.curso);
  const t = R.trayectoria.componerTrayectoria(d);
  const repite = t.repiteActual;
  const pend = R.notas.pendientesDe(d, nivel, repite, R.oferta ? R.oferta.anterioresDeMatricula(d.materias, d.curso) : []);
  const mns = R.notas.noSuperadasDe(d, nivel, repite, anoCurso);
  const avisos = R.avisos.avisosDeAlumno({ unidad: d.unidad, matriculado: registro.matriculado !== false, antiguo: false }, t, deCentro, mns.aviso ? [mns.aviso] : [], filas, anoCurso);
  const censo = d.censoNeae === true;
  return { id: id, nombre: nombre, antiguo: false, curso: texto(d.curso), etapa: nivel.etapa,
    basicos: { unidad: texto(d.unidad), edad: d.edad === undefined || d.edad === null ? '' : d.edad, fechaNacimiento: texto(d.fechaNacimiento), id: String(id), sexo: texto(d.sexo) },
    tutores: R.familia.tutoresDe(d.tutores, true), trayectoria: t, historico: historico, mh: mh,
    notas: { pendientes: pend, noSuperadas: mns.texto },
    diversificacion: R.oferta ? R.oferta.diversificacionDe(d.materias, d.curso) : false,
    neae: { necesidades: censo ? texto(d.censoNecesidades) : '', medidas: censo ? texto(d.censoMedidas) : '', censo: censo },
    matricula: { estado: texto(d.estadoMatricula), materias: (Array.isArray(d.materias) ? d.materias : []).map((m) => texto(m && typeof m === 'object' ? m.materia : m)).filter(Boolean) },
    avisos: avisos, domicilio: dom };
}
