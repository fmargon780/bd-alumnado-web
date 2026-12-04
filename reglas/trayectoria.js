/* La trayectoria de un alumno: PIL, repeticiones y permanencias de la ESO. Solo hace cuentas: recibe lo que da el Centro de datos de un alumno y devuelve resultados.
   No sabe de pantallas, carpetas ni cuadernos. Copiada, sin cambiar ninguna condición, de PilRegla.gs, ComponerAlumnado.gs y ComponerAlumnadoESO.gs de la app de hoy.
   Lo que no se sabe es '?'; lo que no se aplica (Bachillerato, aula específica) es '' (vacío). Todavía no hay correcciones a mano (tema 19): la entrada `correcciones` va vacía. */
export const SIN_DATO = '?';
export const PIL_POR_EDAD = 'SÍ (por edad)';
export const MAX_SUSPENSOS_PROMOCION = 2;
export const MAX_REP_PRIMARIA = 1;
const EDAD_TEORICA = { '1º': 12, '2º': 13, '3º': 14, '4º': 15 };

export function esNumero(v) {
  if (v === null || v === undefined || String(v).trim() === '') return false;
  return !isNaN(Number(String(v).trim().replace(',', '.')));
}
export function aNumero(v) { return Number(String(v).trim().replace(',', '.')); }

/* «SÍ» / «NO» / '' a partir de lo que venga (verdadero, «sí», «Si», «no», 1…). */
export function siNo(v) {
  if (v === true) return 'SÍ';
  if (v === false) return 'NO';
  const t = String(v === null || v === undefined ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
  return t === 'SI' || t === 'TRUE' || t === '1' ? 'SÍ' : (t === 'NO' || t === 'FALSE' || t === '0' ? 'NO' : '');
}

/* El curso como lo da el Centro de datos («2º ESO», «2º», «1º Bachillerato», «Aula específica»): { etapa: 'eso' | 'bach' | 'otra', n: '1º'… }. */
export function nivelDe(curso) {
  const t = String(curso === null || curso === undefined ? '' : curso).trim();
  if (/bach/i.test(t)) return { etapa: 'bach', n: (/^([12])/.exec(t) || [])[1] ? (/^([12])/.exec(t))[1] + 'º' : '' };
  const m = /^([1-4])\s*º?\s*(de\s+)?(e\.?\s*s\.?\s*o\.?)?$/i.exec(t);
  return m ? { etapa: 'eso', n: m[1] + 'º' } : { etapa: 'otra', n: '' };
}

/* La lista de cursos repetidos, venga como texto («2º; 3º») o como lista, siempre como texto. */
function textoDeLista(v) {
  if (Array.isArray(v)) return v.map(String).join(', ');
  return v === null || v === undefined ? '' : String(v).trim();
}

/* Un número de repeticiones de Primaria dentro de lo que permite la ley: ni menos de cero ni más de una. Solo a los estimados por edad. */
export function topeRepPrimaria(v) {
  if (v === '' || v === null || v === undefined || !esNumero(v)) return v === undefined || v === null ? '' : v;
  const n = aNumero(v);
  return n < 0 ? 0 : (n > MAX_REP_PRIMARIA ? MAX_REP_PRIMARIA : n);
}

/* Entrada `d`: { curso ('1º'…), repite ('SÍ'/'NO'/''), repetiaPasado ('SÍ'/'NO'/'?'), repetiaCorregido (bool), total ('' si no se sabe), totalSeguro, sinLocalizar ('' o número), suspPasado (número o '?') }.
   Salida: { pil: 'SÍ' | 'NO' | 'SÍ (por edad)' | '?', puedeSerPil } — `puedeSerPil` es el caso del aviso «Puede ser PIL y no se puede saber aquí». */
export function pilDeAlumno(d) {
  const repite = d.repite, repetiaPasado = d.repetiaPasado, repetiaCorregido = d.repetiaCorregido;
  const total = d.total, totalSeguro = d.totalSeguro, sinLocalizar = d.sinLocalizar, suspPasado = d.suspPasado;
  let pil = '', puedeSerPil = false, noPodiaRepetir = false, noPodiaSeguro = false;
  /* PIL: promocionó por imperativo legal al curso en el que está. Hacen falta las dos: a) el año pasado ya no podía repetir (estaba repitiendo ese curso o tenía gastadas las dos
     permanencias) y b) aun así suspendió más de dos materias. En 1º va siempre NO; quien repite este curso no promocionó, así que no es PIL; lo que no se sabe va con interrogante. */
  if (repetiaPasado === 'SÍ') { noPodiaRepetir = true; noPodiaSeguro = true; }
  else if (total !== '' && total >= 2) { noPodiaRepetir = true; noPodiaSeguro = (totalSeguro >= 2); }
  if (d.curso === '1º') pil = 'NO';
  else if (repite === 'SÍ') pil = 'NO';
  else if (!noPodiaRepetir) {
    if (repetiaPasado === SIN_DATO) pil = SIN_DATO;
    else if (!repetiaCorregido && sinLocalizar !== '' && sinLocalizar > 0 && esNumero(suspPasado) && aNumero(suspPasado) > MAX_SUSPENSOS_PROMOCION) { pil = SIN_DATO; puedeSerPil = true; }
    else pil = 'NO';
  } else if (!esNumero(suspPasado)) pil = SIN_DATO;
  else if (aNumero(suspPasado) > MAX_SUSPENSOS_PROMOCION) pil = noPodiaSeguro ? 'SÍ' : PIL_POR_EDAD;
  else pil = 'NO';
  return { pil: pil, puedeSerPil: puedeSerPil };
}

/* Las repeticiones totales y de qué nos fiamos. `b`: { curso, edad, repESO, repPrim, fuenteExpediente (bool), incorporacionNormal (bool) }; `repPrimaria`: lo corregido a mano ('' si nada).
   Devuelve { primaria2, sinLocalizar, total, totalSeguro }. */
export function pilTotalesDe(b, repPrimaria) {
  const corregido = String(repPrimaria || '').trim();
  const primaria2 = corregido !== '' && !isNaN(Number(corregido)) ? Number(corregido) : b.repPrim;
  let sinLocalizar = '';
  const teorica = EDAD_TEORICA[b.curso];
  if (primaria2 !== '' && teorica && esNumero(b.edad) && esNumero(b.repESO)) {
    const desfase = aNumero(b.edad) - teorica - aNumero(b.repESO) - Number(primaria2);
    sinLocalizar = desfase > 0 ? desfase : 0;
  }
  const total = (primaria2 === '' ? '' : Number(primaria2) + (esNumero(b.repESO) ? aNumero(b.repESO) : 0) + (sinLocalizar === '' ? 0 : sinLocalizar));
  const primariaDocumentada = corregido !== '' || b.fuenteExpediente === true || primaria2 === 0;
  let totalSeguro = esNumero(b.repESO) ? aNumero(b.repESO) : 0;
  if (primariaDocumentada && primaria2 !== '') totalSeguro += Number(primaria2);
  if (b.incorporacionNormal === true && sinLocalizar !== '') totalSeguro += Number(sinLocalizar);
  return { primaria2: primaria2, sinLocalizar: sinLocalizar, total: total, totalSeguro: totalSeguro };
}

/* La trayectoria de un alumno. `d`: lo que da el Centro de datos de ese alumno (`datos` de su registro). Devuelve el cuadro de «Trayectoria» y, en `interno`, lo que necesitan los avisos y las notas. */
export function componerTrayectoria(d) {
  const nivel = nivelDe(d.curso), etapa = nivel.etapa;
  const vacio = { etapa: etapa, pil: '', repiteActual: siNo(d.repiteCurso), noPodra: '', agotadas: '', repeticionesTotales: '', cursosRepetidosEso: '', fuenteEso: '', cursosRepetidosPrimaria: '', fuentePrimaria: '',
    colegioProcedencia: d.centroProcedencia || '', centrosAnteriores: d.centrosSecundaria || '', sinHistorico: false, interno: { puedeSerPil: false } };
  if (etapa !== 'eso') return vacio;
  const curso = nivel.n;
  const sinHistorico = !(Array.isArray(d.trayectoria) && d.trayectoria.length);
  if (sinHistorico) return Object.assign(vacio, { repiteActual: '', fuentePrimaria: 'No consta en el histórico', sinHistorico: true, interno: { puedeSerPil: false, curso: curso } });
  const expSec = d.secundariaExpediente === true, expPrim = d.primariaExpediente === true;
  let repite = siNo(d.repiteCurso);
  const edad = d.edad === undefined || d.edad === null ? '' : d.edad;
  const repESO = d.repeticionesEso === undefined || d.repeticionesEso === null ? '' : d.repeticionesEso;
  let cursosESO = textoDeLista(d.cursosRepetidosEso);
  if (!cursosESO) cursosESO = (esNumero(repESO) && aNumero(repESO) > 0) ? SIN_DATO : '';
  const fuenteEso = d.fuenteEso || (expSec ? 'EXPEDIENTE' : 'HISTÓRICO');
  const fuente = String(d.fuentePrimaria || '');
  let repPrim = d.repeticionesPrimaria === undefined || d.repeticionesPrimaria === null ? '' : d.repeticionesPrimaria;
  if (fuente !== 'EXPEDIENTE') repPrim = topeRepPrimaria(repPrim);
  const avisos = [];
  if (fuente === 'EXPEDIENTE' && esNumero(repPrim) && aNumero(repPrim) > MAX_REP_PRIMARIA) avisos.push({ aviso: 'Más de una repetición en Primaria', detalle: 'Su expediente dice que repitió ' + repPrim + ' cursos de Primaria (' + textoDeLista(d.cursosRepetidosPrimaria) + '), y la ley solo permite uno en toda la etapa. O el alumno estudió parte de Primaria fuera del sistema educativo español, o hay un error en Séneca. He dejado el número que dice el expediente.' });
  const incorporacionNormal = d.primariaInicioNormal === true;
  const t = pilTotalesDe({ curso: curso, edad: edad, repESO: repESO, repPrim: repPrim, fuenteExpediente: fuente === 'EXPEDIENTE', incorporacionNormal: incorporacionNormal }, '');
  let cursoPasado = String(d.cursoAnterior || '').trim(), repetiaPasado = siNo(d.repetiaAnteriorBruto);
  if (expSec && cursoPasado && cursoPasado === curso) repite = 'SÍ';
  const cursosPrimaria = textoDeLista(d.cursosRepetidosPrimaria);
  if (curso === '1º' && repite !== 'SÍ') {
    cursoPasado = '6º de Primaria';
    repetiaPasado = d.primariaCompleto === true ? (cursosPrimaria.indexOf('6º') !== -1 ? 'SÍ' : 'NO') : SIN_DATO;
  } else if (!cursoPasado) { cursoPasado = SIN_DATO; repetiaPasado = SIN_DATO; }
  else if (!repetiaPasado) repetiaPasado = SIN_DATO;
  /* Cuántas suspendió el año pasado: el expediente de Secundaria manda; en 1º, las pendientes de 6º; si no, la columna «Suspensos» del cuaderno de notas. */
  let suspPasado = SIN_DATO;
  if (expSec && esNumero(d.secundariaSuspensosAnterior)) suspPasado = aNumero(d.secundariaSuspensosAnterior);
  else if (curso === '1º' && repite !== 'SÍ') suspPasado = (expPrim && d.primariaAnoSexto) ? (Array.isArray(d.primariaPendientes) ? d.primariaPendientes.length : 0) : SIN_DATO;
  else if (cursoPasado !== SIN_DATO && esNumero(d.suspensosAnteriorCuaderno)) suspPasado = aNumero(d.suspensosAnteriorCuaderno);
  const agotadas = (t.total !== '' && t.total >= 2) ? (t.totalSeguro >= 2 ? 'SÍ' : PIL_POR_EDAD) : 'NO';
  const noPodra = repite === 'SÍ' ? 'SÍ' : agotadas;
  const r = pilDeAlumno({ curso: curso, repite: repite, repetiaPasado: repetiaPasado, repetiaCorregido: false, total: t.total, totalSeguro: t.totalSeguro, sinLocalizar: t.sinLocalizar, suspPasado: suspPasado });
  let cursosPrim = SIN_DATO;
  if (fuente === 'EXPEDIENTE') cursosPrim = cursosPrimaria;
  else if (t.primaria2 === 0) cursosPrim = '';
  return Object.assign(vacio, { pil: r.pil, repiteActual: repite, noPodra: noPodra, agotadas: agotadas, repeticionesTotales: t.total, cursosRepetidosEso: cursosESO, fuenteEso: fuenteEso,
    cursosRepetidosPrimaria: cursosPrim, fuentePrimaria: fuente, sinHistorico: false,
    interno: { puedeSerPil: r.puedeSerPil, curso: curso, sinLocalizar: t.sinLocalizar, incorporacionNormal: incorporacionNormal, expSec: expSec, cursoPasado: cursoPasado, cursoPasadoSinDato: cursoPasado === SIN_DATO, suspPasado: suspPasado, pil: r.pil, avisos: avisos } });
}
