/* La ficha del alumno, solo para mirar. Los mismos recuadros, con los mismos datos y la misma disposición que la ficha de la app de hoy (sin los que entran más adelante:
   Tránsito, Marcas de Jefatura y Observaciones). Nada de aquí se escribe. Recibe la ficha ya montada por reglas/ficha.js y `ctx`: { h, base (pantallas/ficha-base.js), hist (pantallas/ficha-historico.js),
   pedirSituacion(): promesa con la situación familiar de este alumno, avisoCustodia(): promesa con verdadero o falso, copiar(texto), escritura (pantallas/ficha-escribir.js) y escribir (lo que monta js/main.js: con ellos salen Marcas de Jefatura y Observaciones; sin ellos, la ficha es solo para mirar) }. */
const sinDato = (v) => (v === '?' ? 'sin dato' : v);

export function pintarFicha(contenedor, f, ctx) {
  const { h, base, hist } = ctx;
  const campo = (e, v) => base.campo(h, e, v), recuadro = (t, id, clase, ...hijos) => base.recuadro(h, t, id, clase, ...hijos);
  if (!f) { contenedor.append(h('p', { class: 'error', id: 'sin-alumno' }, 'No encuentro a ese alumno.'), h('a', { href: '#/' }, 'Volver al buscador')); return; }
  const sit = hist.pintarSituacion(h, ctx.pedirSituacion);
  const tutores = f.tutores.length ? f.tutores.map((t) => h('p', { class: 'tutor' }, t)) : [h('p', { class: 'campo' }, 'Sin datos.')];
  const familia = recuadro('Familia', 'familia', '', tutores, sit.elemento);
  const cabeza = [h('p', { class: 'volver' }, h('a', { href: '#/' }, '← Volver al buscador')),
    h('div', { class: 'ficha-cabecera' }, h('h2', { id: 'ficha-nombre' }, f.nombre, f.antiguo ? h('span', { class: 'ficha-antiguo' }, ' (antiguo alumno' + (f.motivoBaja ? ' · ' + f.motivoBaja : '') + ')') : null)), base.cajaCopiar(h, f.nombre, f.id, ctx.copiar)];
  if (f.antiguo) {
    contenedor.append(h('div', { class: 'ficha' }, cabeza, h('div', { class: 'ficha-rejilla' }, recuadro('Datos básicos', 'basicos', '', campo('Sexo', f.basicos.sexo), campo('Nº Id. Escolar', f.basicos.id)), familia,
      recuadro('Matriculado en', 'matriculado-en', 'ficha-doble', f.historico.length ? hist.pintarHistorico(h, f.historico, f.mh, []) : h('p', { class: 'campo' }, 'Sin matrículas.')))));
    return;
  }
  const t = f.trayectoria, b = f.basicos;
  const dato = (et, v, fuente) => h('span', { class: 'traz-dato' }, h('span', { class: 'campo' }, et + ':'), ' ' + base.valor(v), fuente ? [' ', h('span', { class: 'fuente-dato' }, '(' + fuente + ')')] : null);
  const trayectoria = recuadro('Trayectoria', 'trayectoria', 'ficha-doble', h('div', { class: 'traz-arriba' }, dato('PIL', t.pil), dato('Repite este curso', t.repiteActual), dato('No podrá repetir este curso', t.noPodra),
    dato('Ha agotado las dos permanencias', t.agotadas), dato('Repeticiones totales', t.repeticionesTotales), dato('Cursos repetidos en ESO', t.cursosRepetidosEso, t.fuenteEso),
    dato('Cursos repetidos en Primaria', t.cursosRepetidosPrimaria, t.fuentePrimaria), dato('Colegio de procedencia', t.colegioProcedencia), dato('Centros anteriores', t.centrosAnteriores)),
  hist.pintarHistorico(h, f.historico, f.mh, f.matricula.materias));
  const p = f.notas.pendientes;
  const notas = recuadro('Notas académicas', 'notas', '', campo('Pendientes de cursos anteriores', p.n ? p.texto : (p.texto === '?' ? 'sin dato' : 'Ninguna')), campo('Suspensas del curso que repite', sinDato(f.notas.noSuperadas)));
  const origen = f.neae.censo ? ' (censo)' : '';
  const neae = recuadro('NEAE', 'neae', '', h('p', {}, h('span', { class: 'campo' }, 'Necesidades:'), ' ' + base.valor(f.neae.necesidades) + origen), h('p', {}, h('span', { class: 'campo' }, 'Medidas y recursos:'), ' ' + base.valor(f.neae.medidas) + origen));
  const mat = f.matricula.materias.map((m) => h('span', { class: 'chip' }, m));
  const matricula = recuadro('Matrícula', 'matricula', '', campo('Estado', f.matricula.estado), h('p', { class: 'campo' }, 'Materias:'), mat.length ? mat : h('span', { class: 'campo' }, '—'));
  const avisosEl = h('div', { id: 'avisos-lista' }, f.avisos.length ? f.avisos.map((a) => h('p', { class: 'aviso-ficha' }, a.aviso + (a.detalle ? ' — ' + a.detalle : ''))) : h('p', { class: 'campo', id: 'sin-avisos' }, 'Sin avisos.'));
  const custodia = h('p', { class: 'sit-fam-aviso', id: 'aviso-custodia', hidden: true });
  const enlace = h('a', { href: '#situacion-familiar' }, '⚠ Comprobar a quién se comunica: ver situación familiar');
  enlace.addEventListener('click', (e) => { e.preventDefault(); if (!sit.abierto()) sit.alternar(); });
  custodia.append(enlace);
  ctx.avisoCustodia().then((si) => { if (si) { custodia.hidden = false; const s = avisosEl.querySelector('#sin-avisos'); if (s && f.avisos.length === 0) s.remove(); } }, () => {});
  const avisos = recuadro('Avisos', 'avisos', '', custodia, avisosEl);
  /* «Informes»: los que se pueden sacar de este alumno (los da reglas/informes-alumno.js). «Abrir» lo hace al momento y lo abre; no guarda nada. */
  const lista = ctx.informesDe ? ctx.informesDe(f) : [], estadoInforme = h('p', { class: 'campo', id: 'estado-informe', 'aria-live': 'polite' });
  const informes = recuadro('Informes', 'informes', '', lista.length ? lista.map((i) => h('p', { class: 'informe-linea' }, i.nombre + ' ', h('button', { type: 'button', 'data-informe': i.clave, onclick: () => { estadoInforme.textContent = ''; Promise.resolve(ctx.abrirInforme(i)).catch(() => { estadoInforme.textContent = 'No se ha podido preparar el informe.'; }); } }, 'Abrir'))) : h('p', { class: 'campo' }, 'No hay informes para este alumno.'), estadoInforme);
  contenedor.append(h('div', { class: 'ficha' }, cabeza, h('div', { class: 'ficha-rejilla' },
    recuadro('Datos básicos', 'basicos', '', campo('Unidad', b.unidad), campo('Edad', b.edad), campo('Fecha de nacimiento', b.fechaNacimiento), campo('Nº Id. Escolar', b.id), campo('Sexo', b.sexo)),
    familia, trayectoria, notas, neae, matricula, avisos, informes,
    ctx.escribir ? [ctx.escritura.pintarMarcas(h, base, ctx.escribir), ctx.escritura.pintarObservaciones(h, base, ctx.escribir)] : null)));
}
