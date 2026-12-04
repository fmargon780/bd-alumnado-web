/* Lo que se despliega en la ficha: el histórico de cursos año a año (con las materias de cada año al pulsar el renglón) y el apartado reservado «Situación familiar».
   Dibujan con `h` (js/dom.js), que les pasa quien las llama: no importan nada. Solo para mirar. */
const FUENTES = { matricula: 'Matrícula', ev: 'Notas del curso pasado', expediente: 'Expediente de Séneca' };
const anoTexto = (ano) => { const n = parseInt(ano, 10); return n ? String(n).slice(-2) + '-' + String(n + 1).slice(-2) : ''; };
const RESULTADOS = { promociona: 'Promociona', repite: 'Repite', titula: 'Titula', anulada: 'Matrícula anulada', traslado: 'Traslado', en_curso: 'En curso', '?': '?' };

function resultado(h, r) {
  const t = r.r === 'otro' ? r.t : (RESULTADOS[r.r] === undefined ? (r.r || '?') : RESULTADOS[r.r]);
  return h('span', { class: 'h-res' + (r.r === 'anulada' || r.r === 'traslado' ? ' gris' : '') }, t, r.r === 'repite' ? [' ', h('span', { class: 'chip rep' }, 'REP')] : null,
    r.d ? [' ', h('span', { class: 'gris', title: 'Séneca no trae el resultado de este año; se deduce del curso siguiente' }, '(deducido)')] : null);
}
const suspensas = (s) => { if (s === '' || s === null || s === undefined) return ''; const n = parseInt(s, 10); return isNaN(n) ? '' : n + (n === 1 ? ' suspensa' : ' suspensas'); };

function materiasAno(h, g, enCurso) {
  const cabecera = enCurso ? h('p', { class: 'campo' }, 'Curso actual, sin notas todavía.') : null;
  if (!g || !g.m || !g.m.length) return [cabecera, h('p', { class: 'campo' }, 'Sin datos de ese año.')];
  const items = g.m.map(function (par) {
    const nota = par[1] === '' || par[1] === null || par[1] === undefined ? '' : String(par[1]);
    const n = Number(nota.replace(',', '.'));
    return h('span', { class: 'mat' + (nota !== '' && !isNaN(n) && n < 5 ? ' susp' : '') }, h('span', { class: 'mat-n' }, par[0]), nota !== '' ? h('b', {}, nota) : null);
  });
  return [cabecera, h('div', { class: 'mat-rejilla' }, items), h('p', { class: 'fuente-materias' }, FUENTES[g.o] || '')];
}

/* `lista`: renglones del histórico; `mh`: { '2025': { o, m } }; `actuales`: las materias de este año (para el renglón «en curso»). */
export function pintarHistorico(h, lista, mh, actuales) {
  if (!lista || !lista.length) return h('p', { class: 'campo' }, 'Sin histórico todavía.');
  let abierto = -1; const bloques = [];
  const cerrar = () => { if (abierto < 0) return; const b = bloques[abierto]; b.det.classList.add('oculto'); b.det.textContent = ''; b.fila.setAttribute('aria-expanded', 'false'); b.fila.classList.remove('abierta'); abierto = -1; };
  const desplegar = (i) => {
    const era = abierto, r = lista[i], b = bloques[i];
    cerrar(); if (era === i) return;
    abierto = i; b.fila.setAttribute('aria-expanded', 'true'); b.fila.classList.add('abierta'); b.det.classList.remove('oculto'); b.det.textContent = '';
    const g = r.r === 'en_curso' && actuales && actuales.length ? { o: 'matricula', m: actuales.map((m) => [m, '']) } : (mh || {})[String(r.a)];
    materiasAno(h, g, r.r === 'en_curso').forEach((x) => { if (x) b.det.append(x); });
  };
  return h('div', { class: 'historico', id: 'historico' }, lista.map(function (r, i) {
    const desplegable = r.r !== 'anulada' && r.r !== 'traslado';
    const fila = h('div', { class: 'hist-fila' + (desplegable ? '' : ' sin-desplegar') }, h('span', { class: 'h-ano' }, anoTexto(r.a)), h('span', { class: 'h-niv' }, r.n), h('span', { class: 'h-uni' }, r.u),
      resultado(h, r), h('span', { class: 'h-cen' }, r.c), h('span', { class: 'h-sus' }, suspensas(r.s)));
    const det = h('div', { class: 'hist-materias oculto' });
    if (desplegable) {
      fila.setAttribute('role', 'button'); fila.tabIndex = 0; fila.setAttribute('aria-expanded', 'false');
      fila.addEventListener('click', () => desplegar(i)); fila.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); desplegar(i); } });
    }
    bloques[i] = { fila: fila, det: det };
    return h('div', { class: 'hist-bloque' }, fila, det);
  }));
}

function renglon(h, etiqueta, d) {
  const t = !d || !d.trae ? 'El fichero de alumnado de Séneca no trae este dato' : (d.texto || 'No consta');
  return h('p', {}, h('span', { class: 'campo' }, etiqueta + ':'), ' ' + t);
}
function panelSituacion(h, r) {
  if (!r || !r.hayFichero) return [h('p', {}, 'No hay situación familiar en el Centro de datos')];
  return [r.avisoCustodia ? h('p', { class: 'sit-fam-aviso' }, '⚠ ', h('strong', {}, 'La custodia no consta como compartida.'), ' Comprueba a quién corresponde recibir comunicaciones y retirar documentación antes de actuar.') : null,
    renglon(h, 'Custodia', r.custodia), renglon(h, 'Familia numerosa', r.familiaNumerosa), renglon(h, 'Domicilio', r.domicilio),
    h('p', { class: 'sit-fam-gris sit-fam-pie' }, 'Dato reservado · solo lectura · viene del fichero de alumnado de Séneca')];
}

/* El apartado «Situación familiar»: cerrado cada vez que se abre una ficha. Al abrirlo llama a `pedir()` (una promesa con lo que da `situacionDe`) y al cerrarlo lo tira todo. Devuelve { elemento, alternar }. */
export function pintarSituacion(h, pedir) {
  let abierto = false, vez = 0;
  const panel = h('div', { class: 'sit-fam-panel oculto', id: 'sit-fam-panel' });
  const linea = h('div', { class: 'sit-fam-linea', id: 'sit-fam-linea', role: 'button', tabindex: '0', 'aria-expanded': 'false' }, '🔒 ', h('strong', {}, 'Situación familiar'), ' ', h('span', { class: 'sit-fam-gris' }, 'reservado · pulsa para ver'));
  const llenar = (hijos) => { panel.textContent = ''; hijos.forEach((x) => { if (x) panel.append(x); }); };
  function alternar() {
    if (abierto) { abierto = false; vez++; linea.setAttribute('aria-expanded', 'false'); panel.classList.add('oculto'); panel.textContent = ''; return; }
    abierto = true; const esta = ++vez;
    linea.setAttribute('aria-expanded', 'true'); panel.classList.remove('oculto'); llenar([h('p', { class: 'sit-fam-gris' }, 'Cargando…')]);
    pedir().then((r) => { if (esta === vez && abierto) llenar(panelSituacion(h, r)); }, () => { if (esta === vez && abierto) llenar([h('p', { class: 'sit-fam-gris' }, 'No se ha podido leer. Cierra y vuelve a abrir el apartado para reintentar.')]); });
  }
  linea.addEventListener('click', alternar); linea.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); alternar(); } });
  return { elemento: h('div', { class: 'sit-fam' }, linea, panel), alternar: alternar, abierto: () => abierto };
}
