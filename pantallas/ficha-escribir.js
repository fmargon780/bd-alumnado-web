/* Lo que se escribe en la ficha: el recuadro «Observaciones» (notas con quién y cuándo; cada persona corrige o borra las suyas) y «Marcas de Jefatura» (tres casillas). Dibujan con `h` (js/dom.js) y
   `base` (pantallas/ficha-base.js), que les pasa quien las llama: no importan nada. `E` lo monta js/main.js:
   { puede, motivo, enlace: { texto, href }, quien, aviso, estado() → { notas, marcas }, anadir(texto), corregir(notaId, texto), borrar(notaId), marca(campo, valor) (cada una devuelve una promesa con
   { ok, error }), fecha(iso), confirmar(texto), etiquetas: { campo: texto } }. Lo escrito solo se da por guardado si `ok`; si no, la pantalla dice que no está guardado y deja lo escrito donde estaba. */
const avisoDe = (h, id, t, error) => h('p', { id: id, class: error ? 'error escribir-estado' : 'campo escribir-estado', role: 'status' }, t || '');

function sinPermiso(h, E, id) {
  return h('p', { class: 'escribir-aviso', id: id }, E.motivo || 'Ahora no se puede escribir.', E.enlace ? [' ', h('a', { href: E.enlace.href }, E.enlace.texto)] : null);
}

export function pintarObservaciones(h, base, E) {
  const caja = base.recuadro(h, 'Observaciones', 'observaciones', 'ficha-ancha');
  let editando = '', borrador = '', mensaje = '', fallo = false, ocupado = false;
  const decir = (t, f) => { mensaje = t || ''; fallo = !!f; };
  function rellenar() {
    while (caja.childNodes.length > 1) caja.removeChild(caja.lastChild);
    const notas = E.estado().notas;
    if (E.aviso) caja.append(h('p', { class: 'error', id: 'aviso-lectura' }, E.aviso));
    if (!notas.length) caja.append(h('p', { class: 'campo', id: 'sin-notas' }, 'Sin notas todavía.'));
    notas.forEach((n) => caja.append(nota(n)));
    if (!E.puede) { caja.append(sinPermiso(h, E, 'aviso-sin-escribir')); return; }
    const area = h('textarea', { id: 'nota-nueva', rows: '2', placeholder: 'Añadir una nota…', 'aria-label': 'Nota nueva' }); area.value = borrador;
    area.addEventListener('input', () => { borrador = area.value; });
    const boton = h('button', { type: 'button', id: 'nota-anadir', class: 'principal' }, ocupado ? 'Guardando…' : 'Añadir nota'); boton.disabled = ocupado;
    boton.addEventListener('click', async () => {
      if (!borrador.trim()) { decir('La nota no puede estar vacía.', true); return rellenar(); }
      const enviado = borrador;
      ocupado = true; decir('Guardando…'); rellenar();
      const r = await E.anadir(enviado);
      ocupado = false;
      if (r.ok) { if (borrador === enviado) borrador = ''; decir('Nota guardada.'); } else decir(r.error + ' La nota NO está guardada.', true);
      rellenar();
    });
    caja.append(h('div', { class: 'nota-nueva' }, area, h('div', { class: 'fila-botones' }, boton)), avisoDe(h, 'observaciones-estado', mensaje, fallo));
  }
  function nota(n) {
    const mia = E.puede && E.quien && n.quien.id === E.quien.id;
    const meta = n.quien.nombre + ' · ' + E.fecha(n.cuando) + (n.corregidaCuando ? ' · corregida el ' + E.fecha(n.corregidaCuando) : '');
    if (mia && editando === n.id) {
      const area = h('textarea', { rows: '2', class: 'nota-edicion', 'aria-label': 'Corregir la nota' }); area.value = n.texto;
      const guardar = h('button', { type: 'button', class: 'principal nota-guardar' }, 'Guardar');
      guardar.addEventListener('click', async () => {
        guardar.disabled = true; decir('Guardando…');
        const r = await E.corregir(n.id, area.value);
        if (r.ok) { editando = ''; decir('Nota corregida.'); } else decir(r.error + ' El cambio NO está guardado.', true);
        rellenar();
      });
      const cancelar = h('button', { type: 'button', class: 'nota-cancelar' }, 'Cancelar'); cancelar.addEventListener('click', () => { editando = ''; decir(''); rellenar(); });
      return h('div', { class: 'nota', 'data-nota': n.id }, area, h('div', { class: 'fila-botones' }, guardar, cancelar));
    }
    const corregir = h('button', { type: 'button', class: 'nota-corregir' }, 'Corregir'); corregir.addEventListener('click', () => { editando = n.id; decir(''); rellenar(); });
    const borrar = h('button', { type: 'button', class: 'nota-borrar' }, 'Borrar');
    borrar.addEventListener('click', async () => {
      if (!E.confirmar('¿Borrar esta nota?')) return;
      decir('Guardando…'); const r = await E.borrar(n.id);
      if (r.ok) decir('Nota borrada.'); else decir(r.error + ' La nota NO se ha borrado.', true);
      rellenar();
    });
    return h('div', { class: 'nota', 'data-nota': n.id }, h('div', { class: 'nota-texto' }, n.texto), h('div', { class: 'nota-meta' }, meta), mia ? h('div', { class: 'fila-botones nota-acciones' }, corregir, borrar) : null);
  }
  rellenar();
  return caja;
}

export function pintarMarcas(h, base, E) {
  const caja = base.recuadro(h, 'Marcas de Jefatura', 'marcas', '');
  let mensaje = '', fallo = false;
  function rellenar() {
    while (caja.childNodes.length > 1) caja.removeChild(caja.lastChild);
    const m = E.estado().marcas;
    Object.keys(E.etiquetas).forEach((campo) => {
      const i = h('input', { type: 'checkbox', id: 'marca-' + campo }); i.checked = !!m[campo]; i.disabled = !E.puede;
      i.addEventListener('change', async () => {
        const quiere = i.checked;
        caja.querySelectorAll('input').forEach((x) => { x.disabled = true; }); mensaje = 'Guardando…'; fallo = false; const t = caja.querySelector('#marcas-estado'); if (t) t.textContent = mensaje;
        const r = await E.marca(campo, quiere);
        if (r.ok) { mensaje = 'Guardado.'; fallo = false; } else { mensaje = r.error + ' La marca NO está guardada.'; fallo = true; }
        rellenar();
      });
      caja.append(h('label', { class: 'marca-check' }, i, ' ' + E.etiquetas[campo]));
    });
    caja.append(avisoDe(h, 'marcas-estado', mensaje, fallo));
    if (!E.puede) caja.append(sinPermiso(h, E, 'aviso-marcas-sin-escribir'));
  }
  rellenar();
  return caja;
}
