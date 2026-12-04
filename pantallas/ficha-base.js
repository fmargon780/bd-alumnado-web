/* Piezas pequeñas de la ficha: el nombre con su número para copiar y los recuadros. Dibujan con `h` (js/dom.js), que les pasa quien las llama: no importan nada. */
const PARTICULAS = ['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'das', 'do', 'dos', 'van', 'von', 'di', 'el'];
const mayusculaInicial = (palabra) => palabra.replace(/(^|[-'’])([^-'’])/g, (m, pre, c) => pre + c.toUpperCase());
export function nombrePropio(t) {
  return String(t === null || t === undefined ? '' : t).toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => ((i > 0 && PARTICULAS.indexOf(w) !== -1) ? w : mayusculaInicial(w))).join(' ');
}
/* «DE LA CRUZ GÓMEZ, MARÍA DEL CARMEN» → «De la Cruz Gómez, María del Carmen 1234567»: lo mismo que copia la ficha de la app de hoy. */
export function textoNombreNumero(nombre, id) {
  const t = String(nombre === null || nombre === undefined ? '' : nombre).trim(), coma = t.indexOf(','), i = String(id === null || id === undefined ? '' : id).trim();
  const n = coma === -1 ? nombrePropio(t) : nombrePropio(t.slice(0, coma)) + ', ' + nombrePropio(t.slice(coma + 1));
  return n + (i ? ' ' + i : '');
}

/* Un valor vacío es «—» (no se aplica); «?» se queda como «?» (no se sabe). */
export const valor = (v) => (v === '' || v === null || v === undefined ? '—' : String(v));

export function campo(h, etiqueta, v) { return h('p', {}, h('span', { class: 'campo' }, etiqueta + ':'), ' ' + valor(v)); }
export function recuadro(h, titulo, id, clase, ...hijos) { return h('div', { class: 'ficha-recuadro' + (clase ? ' ' + clase : ''), 'data-recuadro': id }, h('h3', {}, titulo), ...hijos); }

/* La caja «Para asuntos y ficheros»: el texto ya montado y un botón para copiarlo. `copiar(texto)` lo da quien llama (el portapapeles es del navegador). */
export function cajaCopiar(h, nombre, id, copiar) {
  const texto = textoNombreNumero(nombre, id);
  const entrada = h('input', { type: 'text', readonly: true, value: texto, id: 'copiar-texto', 'aria-label': 'Nombre y número para copiar' });
  const boton = h('button', { type: 'button', id: 'copiar-boton' }, 'Copiar');
  const volver = () => setTimeout(() => { boton.textContent = 'Copiar'; }, 1500);
  const hacer = async () => {
    let ok = false;
    try { ok = await copiar(texto); } catch (e) { ok = false; }
    if (ok) boton.textContent = 'Copiado ✓'; else { entrada.focus(); entrada.select(); boton.textContent = 'Selecciónalo y copia'; }
    volver();
  };
  entrada.addEventListener('click', hacer); boton.addEventListener('click', hacer);
  return h('div', { class: 'copiar-nn' }, h('span', { class: 'copiar-et' }, 'Para asuntos y ficheros'), entrada, boton);
}
