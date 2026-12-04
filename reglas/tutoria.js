/* El tutor o la tutora de cada unidad, a partir de lo que trae el Centro de datos en el conjunto `tutorias` (docs/CONTRATO.md). Solo hace cuentas: recibe los registros y el día de hoy y devuelve quién es. No importa nada.
   Un registro es { id: «2º ESO A», datos: { tutorHoy, tutorHoyId, tutores: [{ id, empleado, desde, hasta, hoy, sustituto }] } }. `hoy` de la parte: el día para el que el Centro de datos calculó `tutorHoy`. */
const texto = (v) => (v === null || v === undefined ? '' : String(v).trim());
const clavePersona = (t) => texto(t.id) || texto(t.empleado);

/* El día de hoy en Madrid, AAAA-MM-DD. */
export function hoyMadrid(fecha) {
  const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(fecha instanceof Date ? fecha : new Date(fecha)).forEach((x) => { p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day;
}
/* «Apellidos, Nombre» → «Nombre Apellidos». */
export function nombreNatural(n) { const t = texto(n), i = t.indexOf(','); return i === -1 ? t : (t.slice(i + 1).trim() + ' ' + t.slice(0, i).trim()).replace(/\s+/g, ' ').trim(); }

/* Quién es el tutor de una unidad hoy: { empleado, id } o null (sin tutor hoy: antes de la primera línea, después de la última, un hueco o dos personas a la vez). Si el día de la parte es hoy vale su `tutorHoy`;
   si no, se saca de `desde` y `hasta` de cada línea (una línea sin fechas no cuenta). */
export function tutorDeUnidad(registro, hoyDeLaParte, hoy) {
  const d = (registro && registro.datos) || {};
  if (hoyDeLaParte === hoy) return texto(d.tutorHoy) ? { empleado: texto(d.tutorHoy), id: texto(d.tutorHoyId) } : null;
  const vigentes = (Array.isArray(d.tutores) ? d.tutores : []).filter((t) => texto(t.desde) && texto(t.hasta) && texto(t.desde) <= hoy && hoy <= texto(t.hasta) && texto(t.empleado));
  const personas = {}; vigentes.forEach((t) => { personas[clavePersona(t)] = t; });
  const claves = Object.keys(personas);
  return claves.length === 1 ? { empleado: texto(personas[claves[0]].empleado), id: texto(personas[claves[0]].id) } : null;
}
/* 'Tutor' | 'Tutora' | 'ambos' según el sexo de su ficha de personal (si se sabe). */
export function tratoDeSexo(v) {
  const t = texto(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (t === 'h' || t === 'v' || /^(hombre|varon|masc)/.test(t)) return 'Tutor';
  if (t === 'm' || t === 'f' || /^(mujer|fem)/.test(t)) return 'Tutora';
  return 'ambos';
}
/* Una función que da `{ nombre, trato }` de cada unidad (o null si no tiene tutor). `registros`: los de la parte; `sexoDe(id)`: el sexo de una persona de personal o ''. */
export function tutorDeCadaUnidad(registros, hoyDeLaParte, hoy, sexoDe) {
  const por = Object.create(null); (registros || []).forEach((r) => { por[texto(r.id)] = r; });
  return (unidad) => { const t = tutorDeUnidad(por[texto(unidad)], hoyDeLaParte, hoy); return t ? { nombre: nombreNatural(t.empleado), trato: tratoDeSexo(sexoDe ? sexoDe(t.id) : '') } : null; };
}
