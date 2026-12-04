/* Construir trozos de pantalla sin tocar innerHTML: todo texto entra como texto. */
export function h(etiqueta, atributos, ...hijos) {
  const e = document.createElement(etiqueta);
  Object.keys(atributos || {}).forEach(function (k) {
    const v = atributos[k];
    if (v === null || v === undefined || v === false) return;
    if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  });
  hijos.flat().forEach(function (x) { if (x !== null && x !== undefined && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x))); });
  return e;
}
export function vaciar(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
