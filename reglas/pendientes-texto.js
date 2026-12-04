/* El texto y la forma de los documentos de pendientes: la relación de cada etapa y las hojas de «enterado» y de seguimiento mensual de cada unidad. Solo hace cuentas: recibe las unidades de reglas/pendientes.js
   y el texto de las hojas y devuelve, página a página, lo que lleva cada documento (más la huella de cada pieza para saber si ha cambiado). No importa nada ni sabe de pantallas, carpetas ni PDF.
   Copiada de PendientesFormas.gs, PendientesWeb.gs, PendientesHtml.gs y SeguimientoHtml.gs de la app de hoy. La huella la calcula quien llama (`H`: texto → texto corto). */
const texto = (v) => (v === null || v === undefined ? '' : String(v));
export const PREFIJO_BACH = 'BACH_';
export const RAYA_EN_BLANCO = '______________________________';
const LOCALIDAD = 'Alhaurín el Grande';
const FIRMA_TUTORIA = '[T:El tutor de la unidad|La tutora de la unidad|Tutoría de la unidad]';
const SUBTITULO_TUTORIA = 'Curso escolar {CURSO_ESCOLAR} · Unidad {UNIDAD} · [T:Tutor|Tutora|Tutoría]: {TUTOR_UNIDAD}';

/* El texto de partida de la ESO, [clave, texto]. En Bachillerato cada clave lleva delante BACH_ y «de ESO» pasa a «de Bachillerato»; LOCALIDAD es común. */
const INICIAL_ESO = [
  ['RELACION_TITULO', 'RELACIÓN DE MATERIAS PENDIENTES DE CURSOS ANTERIORES'], ['RELACION_SUBTITULO', SUBTITULO_TUTORIA], ['RELACION_SIN_PENDIENTES', 'Ningún alumno/a de esta unidad tiene materias pendientes de cursos anteriores.'], ['RELACION_CABECERA', 'Alumno/a | Nº | Materias pendientes'],
  ['ENTERADO_TITULO', 'INFORMACIÓN SOBRE MATERIAS PENDIENTES'],
  ['ENTERADO_PARRAFO_1', '[D.|D.ª] {ALUMNO}, matriculad[o|a] en el curso {CURSO_ESCOLAR} en {CURSO} de ESO, unidad {UNIDAD}, declara haber sido informad[o|a] de que tiene pendientes de superar las siguientes materias de cursos anteriores:'],
  ['ENTERADO_PARRAFO_2', '{MATERIAS}'],
  ['ENTERADO_PARRAFO_3', 'Se informa [al alumno|a la alumna], y a sus representantes legales, que las materias pendientes de cursos anteriores relacionadas en este informe deberán ser recuperadas conforme a las indicaciones del Departamento de Coordinación Didáctica correspondiente, a través del Programa de Refuerzo del Aprendizaje, y dentro de los plazos que dicho departamento establezca para cada una de ellas. El profesorado responsable del seguimiento de cada materia le facilitará el programa, las actividades y el calendario de evaluación. Para cualquier aclaración, podrá dirigirse a la persona que ejerza su tutoría o al Departamento correspondiente.'],
  ['ENTERADO_PARRAFO_4', 'Y para que conste, firman el presente documento en {LOCALIDAD}, a {FECHA}.'], ['ENTERADO_PARRAFO_5', ''], ['ENTERADO_PARRAFO_6', ''],
  ['ENTERADO_FIRMA_1', '[El alumno|La alumna]'], ['ENTERADO_FIRMA_2', 'Padre, madre o tutor/a legal'], ['ENTERADO_FIRMA_3', FIRMA_TUTORIA], ['MATERIAS_CABECERA', 'Materia | Curso'], ['LOCALIDAD', LOCALIDAD],
  ['SEGUIMIENTO_TITULO', 'SEGUIMIENTO MENSUAL DE LAS MATERIAS PENDIENTES'], ['SEGUIMIENTO_SUBTITULO', SUBTITULO_TUTORIA],
  ['SEGUIMIENTO_PARRAFO_1', '[D.|D.ª] {ALUMNO}, matriculad[o|a] en el curso {CURSO_ESCOLAR} en {CURSO} de ESO, unidad {UNIDAD}, tiene pendientes de superar las siguientes materias de cursos anteriores:'],
  ['SEGUIMIENTO_PARRAFO_2', '{MATERIAS}'],
  ['SEGUIMIENTO_PARRAFO_3', 'Con su firma de cada mes, [el alumno|la alumna] declara que está haciendo un seguimiento y un aprovechamiento correctos de las medidas y actividades que se le han propuesto para superar dichas materias.'],
  ['SEGUIMIENTO_PARRAFO_4', ''], ['SEGUIMIENTO_MESES', 'Octubre | Noviembre | Diciembre | Enero | Febrero | Marzo'], ['SEGUIMIENTO_FECHA', 'Fecha: ____ / ____ / ________']];
/* Todas las claves con su texto de partida: las de la ESO y, detrás, las de Bachillerato. */
export const plantillaInicial = () => INICIAL_ESO.concat(INICIAL_ESO.filter((f) => f[0] !== 'LOCALIDAD').map((f) => [PREFIJO_BACH + f[0], f[1].split(' de ESO').join(' de Bachillerato')]));
const esDeBach = (k) => k.indexOf(PREFIJO_BACH) === 0;
/* Las claves que edita la pantalla para una etapa ('ESO' | 'BACH'), en orden; LOCALIDAD sale en las dos. */
export const clavesDeEtapa = (etapa) => plantillaInicial().map((f) => f[0]).filter((k) => (etapa === 'BACH' ? esDeBach(k) || k === 'LOCALIDAD' : !esDeBach(k)));

const parrafosDe = (P, patron) => Object.keys(P).filter((k) => patron.test(k)).sort((a, b) => parseInt(a.split('_')[2], 10) - parseInt(b.split('_')[2], 10)).map((k) => texto(P[k])).filter((t) => t.trim());
/* El texto de las hojas: el de partida con lo que se haya escrito encima (`editado`: { clave: texto }; solo cuentan las claves conocidas). */
export function plantillaDe(editado) {
  const P = {}, ed = editado || {};
  plantillaInicial().forEach((f) => { P[f[0]] = f[0] in ed && typeof ed[f[0]] === 'string' ? ed[f[0]] : f[1]; });
  return P;
}
/* Lo que cambia el texto respecto al de partida: { clave: texto } solo de las claves distintas (es lo que se guarda). */
export function diferenciasConPartida(P) { const d = {}; plantillaInicial().forEach((f) => { if (texto(P[f[0]]) !== f[1]) d[f[0]] = texto(P[f[0]]); }); return d; }
/* El texto que usa un documento de una etapa: para Bachillerato, las claves BACH_ con su nombre sin el prefijo más LOCALIDAD. Añade `parrafos` y `parrafosSeguimiento` (sin los vacíos). */
export function plantillaPorEtapa(P, etapa) {
  const Q = {};
  if (etapa === 'BACH') { Q.LOCALIDAD = P.LOCALIDAD; Object.keys(P).forEach((k) => { if (esDeBach(k)) Q[k.slice(PREFIJO_BACH.length)] = P[k]; }); } else Object.keys(P).forEach((k) => { if (!esDeBach(k)) Q[k] = P[k]; });
  Q.parrafos = parrafosDe(Q, /^ENTERADO_PARRAFO_\d+$/); Q.parrafosSeguimiento = parrafosDe(Q, /^SEGUIMIENTO_PARRAFO_\d+$/);
  return Q;
}
/* El texto de una etapa hecho una sola cadena, para la huella. */
export const textoDeEtapa = (P, etapa) => clavesDeEtapa(etapa).map((k) => k + '=' + texto(P[k])).join('\n');
/* Lo mismo, solo del texto que usa un documento (`tipo`: 'relacion' | 'enterado' | 'seguimiento'): cambiar el título del «enterado» no pone en «Ha cambiado» la relación ni el seguimiento. LOCALIDAD la usan los tres. */
const PREFIJOS = { relacion: ['RELACION_'], enterado: ['ENTERADO_', 'MATERIAS_CABECERA'], seguimiento: ['SEGUIMIENTO_', 'MATERIAS_CABECERA'] };
export const textoDeDocumento = (P, etapa, tipo) => clavesDeEtapa(etapa).filter((k) => { const c = k.replace(/^BACH_/, ''); return c === 'LOCALIDAD' || PREFIJOS[tipo].some((x) => c.indexOf(x) === 0); }).map((k) => k + '=' + texto(P[k])).join('\n');

/* Sustituye [T:m|f|sin saber], [m|f] y {MARCAS}. `genero`: 'm' | 'f' | '' (alumnado; sin saberlo salen las dos formas con «/»). `trato`: 'Tutor' | 'Tutora' | 'ambos' (se desconoce: las dos formas) | '' (la unidad no tiene tutor/a: la tercera forma). */
export function rellenar(t, marcas, genero, trato) {
  let s = texto(t);
  s = s.replace(/\[T:([^[\]|]*)\|([^[\]|]*)(?:\|([^[\]|]*))?\]/g, (_, m, f, sin) => (trato === 'Tutor' ? m : trato === 'Tutora' ? f : trato === '' && sin !== undefined ? sin : m && f ? m + '/' + f : m || f));
  s = s.replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (_, m, f) => (genero === 'm' ? m : genero === 'f' ? f : m && f ? m + '/' + f : m || f));
  Object.keys(marcas).forEach((k) => { if (marcas[k] !== undefined && marcas[k] !== null) s = s.split('{' + k + '}').join(String(marcas[k])); });
  return s;
}
export const partesDeCabecera = (t, n) => { const p = texto(t).split('|').map((x) => x.trim()); while (p.length < n) p.push(''); return p; };

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const sinTildes = (v) => texto(v).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
/* «26-27» → «2026-2027». */
export const cursoLargoDe = (c) => '20' + texto(c).replace('-', '-20');
/* «2 de diciembre de 2026» a partir de AAAA-MM-DD. */
export function fechaEnLetra(iso) { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(texto(iso)); return m ? (+m[3]) + ' de ' + MESES[+m[2] - 1] + ' de ' + m[1] : ''; }
/* «Octubre» + «2026-2027» → «Octubre de 2026»: de septiembre a diciembre, el año en que empieza el curso; de enero a agosto, el siguiente. Lo que no sea un mes se queda tal cual. */
export function mesConAno(nombre, cursoLargo) {
  const t = texto(nombre).trim(), n = MESES.indexOf(sinTildes(t)), m = /(\d{4})/.exec(texto(cursoLargo));
  return n === -1 || !m ? t : t + ' de ' + (n >= 8 ? parseInt(m[1], 10) : parseInt(m[1], 10) + 1);
}
export function mesesDeSeguimiento(PE, cursoLargo) {
  let meses = texto(PE.SEGUIMIENTO_MESES).split('|').map((x) => x.trim()).filter(String);
  if (!meses.length) meses = ['Octubre', 'Noviembre', 'Diciembre', 'Enero', 'Febrero', 'Marzo'];
  return meses.map((m) => mesConAno(m, cursoLargo));
}
/* El alto del hueco de firma (puntos) para que todo quepa en una página: lo que queda, repartido entre las filas de meses, entre 16 y 64. `textos`: los párrafos que salen, ya rellenados. */
export function alturaHueco(nMaterias, nMeses, textos, hayMembrete) {
  const filas = Math.max(1, Math.ceil(nMeses / 3));
  let fijo = (hayMembrete ? 90 : 0) + 34 + 26;
  textos.forEach((t) => { fijo += Math.max(1, Math.ceil(texto(t).length / 95)) * 14 + 10; });
  fijo += (Math.max(1, nMaterias) + 1) * 18 + 12; fijo += filas * (22 + 20 + 26);
  return Math.max(16, Math.min(64, Math.floor((730 - fijo) / filas)));
}

/* ---------- Lo que lleva cada documento ---------- */
const textoDePendiente = (p) => (p.curso ? p.materia + ' (' + p.curso + ')' : p.materia);
const cursoTexto = (u) => texto(u.curso).replace(/\s*BACH$/i, '');
const nombreNatural = (n) => { const t = texto(n).trim(), i = t.indexOf(','); return i === -1 ? t : (t.slice(i + 1).trim() + ' ' + t.slice(0, i).trim()).replace(/\s+/g, ' ').trim(); };
const huellaAlumnos = (H, alumnos) => H(JSON.stringify(alumnos.map((a) => [a.nombre, a.pendientes.map((p) => p.materia + '|' + p.curso)])));
const huellaFamilia = (H, alumnos) => H(JSON.stringify(alumnos.map((a) => [a.sexo, a.tutoresLegales])));
/* `ctx`: { P (el texto de las hojas), curso («26-27»), fecha (en letra), H (huella), nombreRelacion, nombreHoja } */
const tutorDe = (u) => u.tutor || RAYA_EN_BLANCO;

/* La relación de una etapa, página a página, como la compone la app de hoy. `unidades`: las de esa etapa (con y sin pendientes), con `paginar(alumnos)` ya hecho por quien llama. null si no hay unidades. */
export function modeloRelacion(etapa, unidades, ctx, paginar) {
  if (!unidades.length) return null;
  const PE = plantillaPorEtapa(ctx.P, etapa), cab = partesDeCabecera(PE.RELACION_CABECERA, 3), cursoLargo = cursoLargoDe(ctx.curso), paginas = [];
  unidades.forEach((u) => {
    const marcas = { CURSO_ESCOLAR: cursoLargo, UNIDAD: u.unidad, CURSO: cursoTexto(u), TUTOR_UNIDAD: tutorDe(u), LOCALIDAD: PE.LOCALIDAD }, rel = (t) => rellenar(t, marcas, '', u.trato), pags = paginar(u.alumnos);
    pags.forEach((alumnos, i) => paginas.push({ unidad: u.unidad, titulo: rel(PE.RELACION_TITULO), subtitulo: rel(PE.RELACION_SUBTITULO) + (i ? ' (continuación)' : ''), sinPendientes: u.alumnos.length ? '' : rel(PE.RELACION_SIN_PENDIENTES), cab: cab,
      filas: u.alumnos.length ? alumnos.map((a) => [a.nombre, String(a.pendientes.length), a.pendientes.map(textoDePendiente)]) : [], pie: pags.length > 1 ? u.unidad + ' · Página ' + (i + 1) + ' de ' + pags.length : '' }));
  });
  return { etapa: etapa, nombre: ctx.nombreRelacion(etapa, ctx.curso), n: unidades.reduce((s, u) => s + u.alumnos.length, 0), paginas: paginas };
}
/* La pieza de la relación para saber si ha cambiado: { unidad: etapa, n, huellaDatos, huellaIds, partes: { a (alumnado y materias), t (tutores), x (texto) } }. */
export function piezaDeRelacion(etapa, unidades, ctx) {
  const H = ctx.H, n = unidades.reduce((s, u) => s + u.alumnos.length, 0), ids = [];
  unidades.forEach((u) => u.alumnos.forEach((a) => ids.push(String(a.id))));
  const partes = { a: H(unidades.map((u) => u.unidad + ':' + huellaAlumnos(H, u.alumnos)).join('|')), t: H(unidades.map((u) => u.unidad + ':' + (u.tutor || '') + ':' + (u.trato || '')).join('|')), x: H(textoDeDocumento(ctx.P, etapa, 'relacion')) };
  return { unidad: etapa, n: n, huellaDatos: H(JSON.stringify({ n: n, a: partes.a, t: partes.t, x: partes.x })), huellaIds: H(ids.sort().join(',')), partes: partes };
}
/* La pieza de las hojas de una unidad (`enterado` o `seguimiento`): lo mismo, con la familia (nombres de los tutores legales y sexo) además. */
export function piezaDeHoja(u, ctx, tipo) {
  const H = ctx.H, partes = { a: huellaAlumnos(H, u.alumnos), f: huellaFamilia(H, u.alumnos), t: H((u.tutor || '') + ':' + (u.trato || '')), x: H(textoDeDocumento(ctx.P, u.etapa, tipo || 'enterado')) };
  return { unidad: u.unidad, n: u.alumnos.length, huellaDatos: H(JSON.stringify(Object.assign({ n: u.alumnos.length }, partes))), huellaIds: H(u.alumnos.map((a) => String(a.id)).sort().join(',')), partes: partes };
}
/* Las hojas de una unidad (`tipo`: 'enterado' | 'seguimiento'), una página por alumno. Cada página: { alumno, titulo, subtitulo, bloques: [{ texto, negrita } | { materias: { cab, filas } }], firmas (enterado) | meses (seguimiento) }.
   `hayMembrete`: cuenta para el hueco de las firmas del seguimiento. */
export function modeloHojas(tipo, u, ctx, hayMembrete) {
  const PE = plantillaPorEtapa(ctx.P, u.etapa), cursoLargo = cursoLargoDe(ctx.curso), cabM = partesDeCabecera(PE.MATERIAS_CABECERA, 2), meses = tipo === 'seguimiento' ? mesesDeSeguimiento(PE, cursoLargo) : [];
  const paginas = u.alumnos.map((a) => {
    const nombre = nombreNatural(a.nombre), marcas = { ALUMNO: nombre, CURSO: cursoTexto(u), UNIDAD: u.unidad, CURSO_ESCOLAR: cursoLargo, FECHA: ctx.fecha, LOCALIDAD: PE.LOCALIDAD, TUTOR_UNIDAD: tutorDe(u), TUTORES_LEGALES: a.tutoresLegales || '',
      N_PENDIENTES: a.pendientes.length, MATERIAS: a.pendientes.map(textoDePendiente).join('; ') }, rel = (t) => rellenar(t, marcas, a.sexo, u.trato);
    const lista = tipo === 'seguimiento' ? PE.parrafosSeguimiento : PE.parrafos, materias = { cab: cabM, filas: a.pendientes.map((p) => [p.materia, p.curso || '']) };
    const pag = { alumno: nombre, titulo: rel(tipo === 'seguimiento' ? PE.SEGUIMIENTO_TITULO : PE.ENTERADO_TITULO), subtitulo: '', bloques: lista.map((p) => (p.trim() === '{MATERIAS}' ? { materias: materias } : { texto: rel(p), negrita: nombre })) };
    if (tipo === 'seguimiento') {
      pag.subtitulo = rel(PE.SEGUIMIENTO_SUBTITULO).trim() ? rel(PE.SEGUIMIENTO_SUBTITULO) : '';
      const textos = lista.filter((p) => p.trim() !== '{MATERIAS}').map(rel).concat(pag.subtitulo ? [pag.subtitulo] : []);
      pag.meses = { meses: meses, fecha: texto(PE.SEGUIMIENTO_FECHA), nombre: nombre, hueco: alturaHueco(a.pendientes.length, meses.length, textos, hayMembrete) };
    } else pag.firmas = [[PE.ENTERADO_FIRMA_1, nombre], [PE.ENTERADO_FIRMA_2, a.tutoresLegales || ''], [PE.ENTERADO_FIRMA_3, tutorDe(u)]].map((f) => ({ titulo: rel(f[0]), fdo: f[1] }));
    return pag;
  });
  return { unidad: u.unidad, tipo: tipo, nombre: ctx.nombreHoja(tipo, u.unidad, ctx.curso), n: u.alumnos.length, sinSexo: u.alumnos.filter((a) => !a.sexo).length, paginas: paginas };
}
