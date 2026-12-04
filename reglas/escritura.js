/* Lo que se escribe en la ficha: las notas de Observaciones y las marcas de Jefatura. Solo hace cuentas: decide qué se puede guardar y rehace el estado de cada alumno a partir de los cambios
   guardados (un fichero por cambio). No importa nada ni sabe de carpetas ni de pantallas. Mensajes y reglas de la app de hoy (NotasReglas.gs, EscrituraFichaReglas.gs), con «quién» por su número
   de la lista del centro en vez de por correo.
   Un cambio es { tipo, idEscolar, cursoEscolar, quien: { id, nombre }, cuando (ISO en UTC), ... }:
     'nota'            + { notaId, texto }          nota nueva
     'nota-corregida'  + { notaId, texto }
     'nota-borrada'    + { notaId }
     'marca'           + { campo, valor }           una de las tres marcas de Jefatura (de ese curso)
     'consulta'        + { consultaId, nombre, definicion }  una consulta guardada de Estadísticas (sin alumno: no lleva idEscolar); con el mismo consultaId, la nueva sustituye a la anterior si es de la misma persona
     'consulta-borrada' + { consultaId }      (sin alumno; solo vale si la borra quien la guardó)
     'texto-hojas'     + { textos }                 el texto de las hojas de pendientes (sin alumno, no lleva idEscolar): { clave: texto } solo de lo que se ha cambiado; el último manda  */
export const MARCAS = ['conflictivo', 'bilingue', 'exentoFrances'];
export const ETIQUETAS_MARCA = { conflictivo: 'Conflictivo', bilingue: 'Pide bilingüe', exentoFrances: 'Exento de francés' };

const limpio = (v) => String(v === null || v === undefined ? '' : v).trim();

/* El texto de una nota nueva, limpio. */
export function textoDeNota(texto) {
  const t = limpio(texto);
  if (!t) throw new Error('La nota no puede estar vacía.');
  return t;
}
/* El texto nuevo de una nota corregida. `nota` es la nota tal como está ahora (o nada si ya no existe). Solo quien la escribió puede corregirla. */
export function textoCorregido(nota, texto, quien) {
  const t = limpio(texto);
  if (!t) throw new Error('La nota no puede quedar vacía.');
  if (!nota) throw new Error('Esa nota ya no existe.');
  if (!quien || !nota.quien || nota.quien.id !== quien.id) throw new Error('Solo quien escribió la nota puede corregirla.');
  return t;
}
/* ¿Hay que borrar la nota? false si ya no existe (borrar lo que no está no es un error). */
export function puedeBorrar(nota, quien) {
  if (!nota) return false;
  if (!quien || !nota.quien || nota.quien.id !== quien.id) throw new Error('Solo quien escribió la nota puede borrarla.');
  return true;
}
/* Las marcas que quedan al cambiar un campo (`actual` = las marcas de ahora, o nada). */
export function marcaNueva(campo, valor, actual) {
  if (MARCAS.indexOf(campo) === -1) throw new Error('Marca no reconocida.');
  const m = {}; MARCAS.forEach((c) => { m[c] = !!(actual && actual[c]); });
  m[campo] = !!valor;
  return m;
}

/* El número de una nota nueva: único porque lleva la hora, quien la escribe y un trozo aleatorio. */
export const idDeNota = (cuando, quienId, aleatorio) => 'n' + String(cuando).replace(/\D/g, '') + '-' + String(quienId).replace(/[^A-Za-z0-9]/g, '') + '-' + aleatorio;

const SIN_MARCAS = () => ({ conflictivo: false, bilingue: false, exentoFrances: false });

/* El estado de cada alumno a partir de los cambios, en orden de hora (si es la misma, primero las notas nuevas y luego el nombre del fichero). Si dos tocan lo mismo, manda el último; un cambio que no podía hacer esa persona
   (corregir o borrar la nota de otra) se ignora. Las marcas valen solo en el curso `curso`; las notas, en cualquier curso. Devuelve { [idEscolar]: { notas: [la más nueva primero], marcas } }. */
export function rehacer(cambios, curso) {
  const clave = (c) => String(c.cuando || '') + '|' + (c.tipo === 'nota' ? '0' : '1') + '|' + String(c._fichero || '');
  const orden = (cambios || []).filter((c) => c && c.idEscolar && c.tipo).slice().sort((a, b) => (clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : 0));
  const alumnos = Object.create(null);
  orden.forEach((c) => {
    const a = (alumnos[String(c.idEscolar)] = alumnos[String(c.idEscolar)] || { notas: [], marcas: SIN_MARCAS() });
    const i = a.notas.findIndex((n) => n.id === c.notaId), propia = i !== -1 && !!c.quien && a.notas[i].quien.id === c.quien.id;
    if (c.tipo === 'nota') { if (i === -1 && limpio(c.texto) && c.notaId && c.quien) a.notas.push({ id: c.notaId, texto: limpio(c.texto), quien: c.quien, cuando: c.cuando, corregidaCuando: '' }); }
    else if (c.tipo === 'nota-corregida') { if (propia && limpio(c.texto)) { a.notas[i].texto = limpio(c.texto); a.notas[i].corregidaCuando = c.cuando; } }
    else if (c.tipo === 'nota-borrada') { if (propia) a.notas.splice(i, 1); }
    else if (c.tipo === 'marca') { if (c.cursoEscolar === curso && MARCAS.indexOf(c.campo) !== -1) a.marcas[c.campo] = !!c.valor; }
  });
  Object.keys(alumnos).forEach((id) => alumnos[id].notas.reverse());
  return alumnos;
}
export const estadoDe = (rehecho, id) => (rehecho && rehecho[String(id)]) || { notas: [], marcas: SIN_MARCAS() };

/* «2 dic 2026, 22:36», en hora de Madrid, a partir de una hora ISO en UTC. */
export function fechaMadrid(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach((x) => { p[x.type] = x.value; });
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return +p.day + ' ' + meses[+p.month - 1] + ' ' + p.year + ', ' + p.hour + ':' + p.minute;
}

/* Lo que se guarda como texto de las hojas: { clave: texto } solo con textos (hasta 5000 letras cada uno). Lanza si no vale. */
export function textosDeHojas(textos) {
  const t = {};
  Object.keys(textos || {}).forEach((k) => { if (typeof textos[k] !== 'string') throw new Error('El texto de las hojas no es válido.'); if (textos[k].length > 5000) throw new Error('Un texto de las hojas es demasiado largo.'); t[k] = textos[k]; });
  return t;
}
/* El texto de las hojas de pendientes que vale ahora para el curso `curso`: lo del último cambio guardado (ya trae lo que se ha cambiado respecto al de partida); sin ninguno, {}. */
export function textoDeHojas(cambios, curso) {
  const clave = (c) => String(c.cuando || '') + '|' + String(c._fichero || '');
  const l = (cambios || []).filter((c) => c && c.tipo === 'texto-hojas' && c.cursoEscolar === curso && c.textos && typeof c.textos === 'object').sort((a, b) => (clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : 0));
  return l.length ? l[l.length - 1].textos : {};
}

/* El número de una consulta nueva: único porque lleva la hora, quien la guarda y un trozo aleatorio. */
export const idDeConsulta = (cuando, quienId, aleatorio) => 'q' + String(cuando).replace(/\D/g, '') + '-' + String(quienId).replace(/[^A-Za-z0-9]/g, '') + '-' + aleatorio;
/* Las consultas guardadas de Estadísticas a partir de los cambios, en orden de hora: [{ id, nombre, definicion, quien, cuando }]. Una con el mismo número solo la sustituye quien la guardó; borrar la de otra persona se ignora.
   Valen en cualquier curso (no dependen del curso escolar). */
export function consultasDe(cambios) {
  const clave = (c) => String(c.cuando || '') + '|' + String(c._fichero || '');
  const orden = (cambios || []).filter((c) => c && (c.tipo === 'consulta' || c.tipo === 'consulta-borrada') && c.consultaId).slice().sort((a, b) => (clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : 0));
  const lista = [];
  orden.forEach((c) => {
    const i = lista.findIndex((x) => x.id === c.consultaId), propia = i !== -1 && !!c.quien && lista[i].quien.id === c.quien.id;
    if (c.tipo === 'consulta') {
      if (!c.quien || !limpio(c.nombre) || !c.definicion || typeof c.definicion !== 'object') return;
      const x = { id: c.consultaId, nombre: limpio(c.nombre), definicion: c.definicion, quien: c.quien, cuando: c.cuando };
      if (i === -1) lista.push(x); else if (propia) lista[i] = x;
    } else if (propia) lista.splice(i, 1);
  });
  return lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
