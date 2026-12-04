/* Los avisos de la ficha de un alumno. Solo hacen cuentas: reciben lo ya calculado de un alumno y devuelven la lista de avisos { aviso, detalle }.
   Copiados de AvisosRegla.gs y ComponerAlumnado*.gs de la app de hoy, con el mismo texto; solo cambian las frases que mandaban escribir en una hoja de la app de hoy o dejar un fichero en
   su carpeta (aquí los ficheros los suelta quien los tenga en el Centro de datos, y escribir a mano llega con el tema 19). No cuentan los avisos de matrícula (tema 17). */
const PIL_POR_EDAD = 'SÍ (por edad)';

const normalizar = (t) => String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function avisoVaPorDetras(sinLocalizar, incorporacionNormal) {
  if (!(sinLocalizar !== '' && sinLocalizar > 0 && !incorporacionNormal)) return null;
  return { aviso: 'Va por detrás de su edad y no sabemos por qué',
    detalle: 'Le faltan ' + sinLocalizar + ' año(s) que ninguna de nuestras fuentes explica. Puede que repitiera en otro centro, o que se incorporara tarde al sistema educativo español. Mientras no se sepa, su PIL sale como "' + PIL_POR_EDAD + '".' };
}

export function avisoPuedeSerPil(puedeSerPil, suspPasado, sinLocalizar) {
  if (!puedeSerPil) return null;
  return { aviso: 'Puede ser PIL y no se puede saber aquí',
    detalle: 'El año pasado suspendió ' + suspPasado + ' materias, y le falta ' + sinLocalizar + ' año que ninguna de nuestras fuentes explica. Si ese año lo perdió repitiendo el curso pasado en otro centro, no podía volver a repetirlo y es PIL. Míralo en Séneca.' };
}

/* `d`: { expSec, cursoPasadoSinDato, sinLocalizar, pil, curso ('1º'…) } */
export function avisoHaceFaltaSecundaria(d) {
  if (!(!d.expSec && d.curso !== '1º' && ((d.sinLocalizar !== '' && d.sinLocalizar > 0) || d.cursoPasadoSinDato || d.pil === '?'))) return null;
  return { aviso: 'Hace falta su expediente de Secundaria',
    detalle: 'Su trayectoria en la ESO no cuadra con lo que ve el histórico de este centro' + ((d.sinLocalizar !== '' && d.sinLocalizar > 0) ? ', y le falta ' + d.sinLocalizar + ' año que nada explica' : '') +
      '. Descarga de Séneca su expediente académico de Secundaria y suéltalo en el Centro de datos: trae sus años en otros institutos y cierra el caso solo.' };
}

/* Lo que dicen los avisos del Centro de datos que llevan el número de un alumno (lista cerrada, docs/CONTRATO.md). Los que no llevan número o no se conocen no se enseñan. */
const DE_CENTRO = {
  'matricula-repetida': () => ({ aviso: 'Dos alumnos con el mismo nombre', detalle: '' }),
  'expediente-ambiguo': (d) => ({ aviso: 'Expediente ambiguo por nombre repetido', detalle: etapa(d) }),
  'expediente-repetido': () => ({ aviso: 'Dos expedientes para el mismo alumno', detalle: '' }),
  'expediente-ilegible': (d) => ({ aviso: 'Expediente de ' + etapa(d) + ' ilegible', detalle: d.detalle || '' }),
  'expediente-aviso': (d) => ({ aviso: 'Expediente de ' + etapa(d), detalle: d.detalle || '' }),
  'cuaderno-nombre-incompleto': (d) => ({ aviso: 'Nombre incompleto en el cuaderno de notas', detalle: 'En la hoja figura como "' + (d.enLaHoja || '') + '", sin el segundo apellido. Se ha dado por hecho que es el mismo alumno, porque no hay ningún otro que encaje.' }),
  'cuaderno-fichero': (d) => ({ aviso: 'Cuaderno de notas', detalle: d.detalle || '' })
};
const etapa = (d) => (d && d.etapa === 'primaria' ? 'Primaria' : 'Secundaria');

export function avisosDelCentro(avisos, id) {
  const sal = [];
  (avisos || []).forEach(function (a) {
    if (!a || String(a.id === null || a.id === undefined ? '' : a.id) !== String(id) || !DE_CENTRO[a.tipo]) return;
    sal.push(DE_CENTRO[a.tipo](a.datos || {}));
  });
  return sal;
}

/* Todos los avisos de un alumno, en el orden de la app de hoy. `a`: { unidad, matriculado, antiguo }; `t`: lo que devolvió componerTrayectoria; `extra`: avisos que ya sabe quien llama (el de «Repetidor sin notas…»);
   `trayectoria`: sus matrículas año a año [{ ano, unidad }]; `anoCurso`: 2026 para el curso 26-27. */
export function avisosDeAlumno(a, t, deCentro, extra, trayectoria, anoCurso) {
  const sal = [];
  if (a.antiguo) return deCentro.slice();
  if (t.etapa === 'eso' && t.sinHistorico) sal.push({ aviso: 'No está en el histórico de matrículas', detalle: 'No se pueden calcular sus repeticiones' });
  const i = t.interno || {};
  if (t.etapa === 'eso' && !t.sinHistorico) {
    (i.avisos || []).forEach((x) => sal.push(x));
    [avisoVaPorDetras(i.sinLocalizar === undefined ? '' : i.sinLocalizar, i.incorporacionNormal), avisoPuedeSerPil(i.puedeSerPil, i.suspPasado, i.sinLocalizar),
      avisoHaceFaltaSecundaria({ expSec: !!i.expSec, cursoPasadoSinDato: !!i.cursoPasadoSinDato, sinLocalizar: i.sinLocalizar === undefined ? '' : i.sinLocalizar, pil: i.pil, curso: i.curso })].forEach((x) => { if (x) sal.push(x); });
  }
  (extra || []).forEach((x) => sal.push(x));
  if (!String(a.unidad || '').trim() && a.matriculado !== false) sal.push({ aviso: 'Sin unidad asignada', detalle: 'No aparecerá en ningún informe de grupo' });
  const ultima = (trayectoria || []).filter((x) => parseInt(x.ano, 10) === anoCurso)[0];
  if (ultima && ultima.unidad && a.unidad && normalizar(ultima.unidad) !== normalizar(a.unidad)) sal.push({ aviso: 'Unidad distinta en el histórico', detalle: 'Matrícula: ' + a.unidad + ' / Histórico: ' + ultima.unidad });
  return sal.concat(deCentro);
}
