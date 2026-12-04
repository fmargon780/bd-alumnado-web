/* La regla del buscador. Solo hace cuentas: recibe alumnos y un texto y devuelve resultados. No sabe de pantallas, carpetas ni cuadernos.
   Alumno: { id, nombre, curso, unidad, antiguo }. */
export const MAX_RESULTADOS = 25;
export const MIN_LETRAS = 3;
export const MIN_CIFRAS = 3;

/* Sin tildes, en minúsculas y con los espacios justos. */
export function normalizar(t) {
  return String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/* Devuelve { estado: 'corto' | 'ok', total, hayMas, resultados }. Con menos de tres letras (o tres cifras si es un número) no busca.
   Por nombre: cada palabra del texto tiene que estar en el nombre, en cualquier parte. Por número: el número de identificación escolar lo contiene y el exacto va el primero.
   Primero los de este curso y después los antiguos; dentro de cada grupo, por nombre. */
export function buscar(alumnos, texto, max = MAX_RESULTADOS) {
  const q = normalizar(texto);
  const esNumero = /^\d+$/.test(q);
  if (esNumero ? q.length < MIN_CIFRAS : q.replace(/ /g, '').length < MIN_LETRAS) return { estado: 'corto', total: 0, hayMas: false, resultados: [] };
  const palabras = q.split(' ');
  const hallados = [];
  alumnos.forEach(function (a) {
    const id = String(a.id || '');
    if (esNumero ? id.indexOf(q) !== -1 : palabras.every(function (p) { return normalizar(a.nombre).indexOf(p) !== -1; })) hallados.push(a);
  });
  hallados.sort(function (a, b) {
    if (esNumero) { const ea = String(a.id) === q ? 0 : 1, eb = String(b.id) === q ? 0 : 1; if (ea !== eb) return ea - eb; }
    if (!!a.antiguo !== !!b.antiguo) return a.antiguo ? 1 : -1;
    const na = normalizar(a.nombre), nb = normalizar(b.nombre);
    return na < nb ? -1 : na > nb ? 1 : (String(a.id) < String(b.id) ? -1 : 1);
  });
  return { estado: 'ok', total: hallados.length, hayMas: hallados.length > max, resultados: hallados.slice(0, max) };
}

/* Lo que enseña cada resultado: nombre, curso y grupo («2º ESO · 2º ESO A»). Los antiguos llevan «(antiguo alumno)». */
export function lineaDeResultado(a) {
  const trozos = [a.curso, a.unidad].filter(function (x, i, l) { return x && l.indexOf(x) === i; });
  return { nombre: a.nombre, detalle: trozos.join(' · ') + (a.antiguo ? (trozos.length ? ' ' : '') + '(antiguo alumno)' : ''), curso: a.curso || '', unidad: a.unidad || '' };
}
