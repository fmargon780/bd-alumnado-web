/* La columna MATRÍCULA de los informes de Bachillerato: si la matrícula de Séneca de un alumno es la que tiene que ser. Solo hace cuentas: recibe lo que el alumno tiene (reglas/oferta.js: `perfilDeMatricula`), la oferta
   (`lineasDeOferta`) y el reparto de Jefatura, y devuelve «OK», un resumen corto («falta MAT · sobra CC») o «?». No importa nada ni sabe de pantallas, carpetas ni cuadernos.
   Copiada SIN CAMBIAR NI UNA CONDICIÓN de `reglaCuentaDeMatricula_` (MatriculaCuenta.gs) y de `lineaAplica_`, `oblQuien_`, `oblCondicion_`, `nombreDeCuadro_`, `reglaCodigosDeJefatura_` y `lineaDeCodigoOferta_` (MatriculaReglas.gs)
   de la app de hoy; solo vale para Bachillerato (la rama de diversificación de la ESO no está).

     Lo que debe tener  =  las obligatorias de su curso y modalidad (según la oferta) + lo que Jefatura eligió para él
     Lo que tiene       =  lo que está en Séneca (MATR, CONV y APRO)
     FALTAN = lo que debe tener y no tiene · SOBRAN = lo que tiene y no debe tener */
export const MATRICULA_OK = 'OK';
export const MATRICULA_SIN_DATO = '?';
export const MATRICULA_SIN_JEFATURA = 'Sin reparto definitivo';
const OBL_CONDICION = 'Solo quienes cursan ';

const normal = (v) => String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toLowerCase();
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());
const codigoLimpio = (v) => String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

/* Los números de un curso escolar («26-27», «2026-2027») como «26-27»; si no se entiende, ''. Sirve para saber si el reparto de Jefatura es de este curso. */
export function cursoEscolarCorto(c) {
  const m = /^\s*(\d{2}|\d{4})\s*[-/]\s*(\d{2}|\d{4})\s*$/.exec(String(c === null || c === undefined ? '' : c));
  return m ? m[1].slice(-2) + '-' + m[2].slice(-2) : '';
}

/* Cuántas hay que elegir de un cuadro: «Modalidad (elegir 2)» → 2; si no lo dice, una. */
const cuantasDelCuadro = (t) => { const m = /\(\s*elegir\s+(\d+)\s*\)/i.exec(String(t || '')), n = m ? parseInt(m[1], 10) : 1; return isNaN(n) || n < 1 ? 1 : n; };
/* El nombre de un cuadro sin su «(elegir N)». */
const nombreDeCuadro = (c) => String(c || '').split('(')[0].trim().replace(/^Modalidad:\s*/i, '');
/* Lo escrito en «Quién la cursa». */
function quienEs(t) {
  const n = normal(t);
  if (n.indexOf('solo diver') === 0) return 'diver';
  if (n.indexOf('todos menos') === 0) return 'ordinario';
  if (n.indexOf('solo quienes cursan') === 0) return 'condicion';
  if (n.indexOf('solo ciencias') === 0) return 'ciencias';
  if (n.indexOf('solo human') === 0) return 'humanidades';
  return 'todos';
}
const condicionDe = (t) => (normal(t).indexOf('solo quienes cursan') === 0 ? texto(t).substring(OBL_CONDICION.length).trim() : '');

/* Las líneas de la oferta de un curso (`lineasDeOferta`) listas para la cuenta: con cuántas hay que elegir de su cuadro y sus códigos de Jefatura (la columna `jef`, separados por coma, punto y coma o punto medio). */
export function lineasDeCuenta(lineas) {
  return (Array.isArray(lineas) ? lineas : []).map((l) => Object.assign({}, l, { cuantas: cuantasDelCuadro(l.cuadro), jef: texto(l.jef).split(/[,;·]/).map((x) => x.trim()).filter(Boolean) }));
}

/* ¿Esta línea de la oferta le toca a este alumno? `a`: { diver, modalidad ('ciencias' | 'humanidades' | ''), tiene }. */
function lineaAplica(l, a) {
  const q = quienEs(l.quien);
  if (q === 'ordinario') return !a.diver;
  if (q === 'diver') return !!a.diver;
  if (q === 'ciencias') return a.modalidad === 'ciencias';
  if (q === 'humanidades') return a.modalidad === 'humanidades';
  if (q === 'condicion') return !!a.tiene[normal(condicionDe(l.quien))];
  return true;
}

/* A qué línea de la oferta se refiere un código de Jefatura: por su código de Jefatura, por su abreviatura, por su nombre o, si hay UNA sola materia del curso que empiece así (tres letras o más), por el principio de su nombre. null si a ninguna. */
function lineaDeCodigo(lineas, codigo) {
  const c = codigoLimpio(codigo);
  if (!c) return null;
  for (let i = 0; i < lineas.length; i++) for (let j = 0; j < lineas[i].jef.length; j++) if (codigoLimpio(lineas[i].jef[j]) === c) return lineas[i];
  for (let i = 0; i < lineas.length; i++) if (codigoLimpio(lineas[i].abrev) === c) return lineas[i];
  for (let i = 0; i < lineas.length; i++) if (codigoLimpio(lineas[i].materia) === c) return lineas[i];
  if (c.length >= 3) {
    const cn = normal(c);
    const l = lineas.filter((x) => normal(x.materia).indexOf(cn) === 0);
    if (l.length === 1) return l[0];
  }
  return null;
}

/* Los códigos que Jefatura ha escrito para un alumno, todos juntos: los seis de `bac` (cada uno puede llevar varios separados por barra) o, si no los hay, religión y optativa. */
function codigosDeJefatura(j) {
  const salida = [], mete = (v) => String(v === null || v === undefined ? '' : v).split('/').forEach((x) => { const t = x.trim(); if (t) salida.push(t); });
  if (!j) return salida;
  if (j.bac && j.bac.length) j.bac.forEach(mete); else ['rel', 'opt', 'mat', 'opc1', 'opc2', 'opc3', 'opc4', 'alct'].forEach((k) => mete(j[k]));
  return salida;
}

/* LA CUENTA. Devuelve { corto, faltan: [texto], sobran: [texto], notas: [texto] }.
   a       { curso, tiene: { materia normalizada: nombre }, aprobada: { materia normalizada: true } (APRO), modalidad, existe: { materia normalizada: true } (las que son columna de Séneca) }
   j       su fila de Jefatura { bac: [códigos] }, o null si no está
   hayJef  si el reparto de Jefatura trae ese curso (si no, no se le puede reprochar nada a Jefatura)
   lineas  las líneas de la oferta de su curso (`lineasDeCuenta`) */
export function cuentaDeMatricula(a, j, hayJef, lineas) {
  const salida = { corto: MATRICULA_OK, faltan: [], sobran: [], notas: [] };
  if (!lineas.length) { salida.corto = MATRICULA_SIN_DATO; salida.notas.push('La oferta no tiene líneas de ' + a.curso + ': no se puede comprobar.'); return salida; }
  if (!a.modalidad) { salida.corto = MATRICULA_SIN_DATO; salida.notas.push('Modalidad sin identificar: no se puede comprobar.'); return salida; }

  /* Las líneas que le tocan, una por materia (si una sale en dos, manda la primera) y, aparte, cualquier línea del curso por materia para explicar los sobrantes. */
  const porMateria = {}, orden = [], cualquiera = {};
  lineas.forEach((l) => { const n = normal(l.materia); if (!cualquiera[n]) cualquiera[n] = l; if (lineaAplica(l, a) && !porMateria[n]) { porMateria[n] = l; orden.push(n); } });

  /* Lo que Jefatura quiere, traducido a líneas de la oferta. */
  const quiere = {}, sinTraducir = [], noLeToca = [];
  codigosDeJefatura(j).forEach((c) => {
    const l = lineaDeCodigo(lineas, c);
    if (!l) { if (sinTraducir.indexOf(c) === -1) sinTraducir.push(c); return; }
    const n = normal(l.materia);
    if (!porMateria[n]) { noLeToca.push(l.materia + ' (' + l.quien + ')'); return; }
    quiere[n] = true;
  });
  if (sinTraducir.length) salida.notas.push('Jefatura escribe ' + sinTraducir.map((c) => '"' + c + '"').join(', ') + ' y no se sabe qué materia es; ese cuadro se comprueba contando.');
  if (noLeToca.length) salida.notas.push('Jefatura le pone ' + noLeToca.join(', ') + ', que no le corresponde.');
  if (!j && hayJef) salida.notas.push('No se ha encontrado en el reparto de Jefatura: solo se ha contado que tenga el número correcto.');

  /* Quien repite 2º tiene materias APRO (las aprobó el año pasado y no las vuelve a cursar): lo aprobado nunca falta ni sobra, de los cuadros solo se le exige lo que escribe Jefatura y lo que curse sin que Jefatura lo ponga, sobra. */
  const aprobada = a.aprobada || {}, repite = Object.keys(aprobada).length > 0;
  if (repite) salida.notas.push('Repite: lo aprobado el año pasado no cuenta y solo se le exige lo que escribe Jefatura.');

  /* Las obligatorias, una a una; los cuadros, agrupados. */
  const cuadros = {}, ordenCuadros = [], faltan = [], sobran = [], abrevDe = (l) => l.abrev || l.materia;
  orden.forEach((n) => {
    const l = porMateria[n];
    if (!l.cuadro) {
      /* Una obligatoria que no es columna de Séneca no se le puede exigir a nadie. */
      if (a.existe && !a.existe[n]) return;
      if (!a.tiene[n]) faltan.push({ l });
      return;
    }
    if (!cuadros[l.cuadro]) { cuadros[l.cuadro] = { cuantas: l.cuantas, lineas: [], sen: [], jef: [] }; ordenCuadros.push(l.cuadro); }
    const C = cuadros[l.cuadro];
    C.lineas.push(l);
    if (a.tiene[n] && !aprobada[n]) C.sen.push(l);
    if (quiere[n]) C.jef.push(l);
  });

  ordenCuadros.forEach((nombre) => {
    const C = cuadros[nombre], corto = nombreDeCuadro(nombre), jefAbrevs = C.jef.map(abrevDe).join(', ');
    /* Lo que Jefatura pide y no está (ni cursada ni aprobada). */
    const jefFaltan = C.jef.filter((l) => !a.tiene[normal(l.materia)]);
    jefFaltan.forEach((l) => faltan.push({ l }));
    if (repite) {
      /* Quien repite solo cursa lo que Jefatura le pone; si no está en el reparto, no se le puede reprochar nada. */
      if (j) C.sen.forEach((l) => { if (!quiere[normal(l.materia)]) sobran.push({ l }); });
      return;
    }
    if (C.jef.length >= C.cuantas) {
      /* Jefatura ha rellenado el cuadro entero: lo demás sobra. */
      C.sen.forEach((l) => { if (!quiere[normal(l.materia)]) sobran.push({ l }); });
      /* Jefatura pone más de las que hay que cursar: se avisa y, si en Séneca también hay de más, sobran todas las de Jefatura que tiene (no se sabe cuál). */
      if (C.jef.length > C.cuantas) {
        salida.notas.push('Jefatura le pone ' + C.jef.length + ' materias de "' + corto + '" (' + jefAbrevs + ') y hay que cursar ' + C.cuantas + '.');
        const deJef = C.sen.filter((l) => quiere[normal(l.materia)]);
        if (deJef.length > C.cuantas) deJef.forEach((l) => sobran.push({ l }));
      }
      return;
    }
    /* Jefatura no lo dice, o no entero: se cuenta (lo que tendría tras poner lo que Jefatura pide). */
    const efectivo = C.sen.length + jefFaltan.length;
    if (efectivo < C.cuantas) { const d = C.cuantas - efectivo; faltan.push({ texto: d + ' de ' + corto }); }
    else if (efectivo > C.cuantas) C.sen.forEach((l) => { if (!quiere[normal(l.materia)]) sobran.push({ l }); });
  });

  /* Lo que está en Séneca y no le corresponde (lo aprobado el año pasado no se discute). */
  Object.keys(a.tiene).forEach((n) => {
    if (porMateria[n] || aprobada[n]) return;
    const l = cualquiera[n];
    sobran.push(l ? { l } : { texto: String(a.tiene[n]) });
  });

  const corto = (x) => (x.l ? abrevDe(x.l) : x.texto), largo = (x) => (x.l ? x.l.materia : x.texto);
  salida.faltan = faltan.map(largo); salida.sobran = sobran.map(largo);
  const partes = [];
  if (faltan.length) partes.push((faltan.length === 1 ? 'falta ' : 'faltan ') + faltan.map(corto).join(', '));
  if (sobran.length) partes.push((sobran.length === 1 ? 'sobra ' : 'sobran ') + sobran.map(corto).join(', '));
  salida.corto = partes.length ? partes.join(' · ') : MATRICULA_OK;
  /* Que nunca se calle: sin fila de Jefatura, la cuenta puede salir bien por casualidad (la materia equivocada da el mismo número que la correcta). */
  if (!j && hayJef && salida.corto === MATRICULA_OK) salida.corto = MATRICULA_SIN_JEFATURA;
  return salida;
}

/* La fila de Jefatura de un alumno en el reparto copiado (`REPARTO-JEFATURA-BACH.json`: { cursos: { '1º BACH': { id: [grupo, optativa, rel, [seis códigos]] } } }), o null. */
export function jefaturaDe(reparto, curso, id) {
  const f = reparto && reparto.cursos && reparto.cursos[curso] && Object.prototype.hasOwnProperty.call(reparto.cursos[curso], String(id)) ? reparto.cursos[curso][String(id)] : null;
  return Array.isArray(f) ? { opt: texto(f[1]), rel: texto(f[2]), bac: Array.isArray(f[3]) ? f[3].map(texto) : [] } : null;
}

/* La MATRÍCULA de todos los alumnos de Bachillerato. `items`: [{ id, perfil }] con el perfil de `perfilDeMatricula` (reglas/oferta.js); `oferta`: `lineasDeOferta`; `reparto`: el de Jefatura ya leído y comprobado que es de este curso escolar, o null.
   Una obligatoria «es columna de Séneca» si algún alumno de ese curso la tiene (en Séneca cada columna sale en el fichero de todos). Devuelve { porId: { id: { corto, sinReparto } } }; `sinReparto`: hay reparto y el alumno no está en él. */
export function matriculasDeBachillerato(items, oferta, reparto) {
  const porCurso = {}, porId = {};
  (items || []).forEach((it) => { const c = it.perfil && it.perfil.curso; if (c) (porCurso[c] = porCurso[c] || []).push(it); });
  Object.keys(porCurso).forEach((curso) => {
    const lineas = lineasDeCuenta((oferta || {})[curso]), grupo = porCurso[curso], existe = {};
    grupo.forEach((it) => Object.keys(it.perfil.tiene).forEach((k) => { existe[k] = true; }));
    const hayJef = grupo.some((it) => !!jefaturaDe(reparto, curso, it.id));
    grupo.forEach((it) => {
      const j = jefaturaDe(reparto, curso, it.id), p = it.perfil;
      let r;
      try { r = cuentaDeMatricula({ curso, tiene: p.tiene, aprobada: p.aprobada, modalidad: p.modalidad, existe }, j, hayJef, lineas); } catch (e) { r = { corto: MATRICULA_SIN_DATO }; }
      porId[String(it.id)] = { corto: r.corto, sinReparto: !!reparto && !j };
    });
  });
  return { porId };
}
