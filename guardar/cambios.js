/* Guardar lo que se escribe: un fichero por cambio en `cambios/` de la carpeta propia de la app («BD ALUMNADO»). Nunca se reescribe un fichero: dos personas no se pisan. Es común a toda la app: las
   tareas que guardan algo más (correcciones, llamadas…) lo usan igual. No importa nada: `fs` ({ escribirTexto, leerTexto, listarNombres }, de datos/carpetas.js) y las reglas (`R`, reglas/escritura.js)
   las pasa quien llama. */
export const CARPETA_CAMBIOS = 'cambios';
const SIN_ALUMNO = ['texto-hojas', 'consulta', 'consulta-borrada'];   // los cambios que no son de un alumno (el texto de las hojas de pendientes, las consultas de Estadísticas): no llevan idEscolar

const aleatorioDe = () => { const b = new Uint8Array(4); globalThis.crypto.getRandomValues(b); return Array.from(b).map((x) => x.toString(36).padStart(2, '0')).join('').slice(0, 6); };
export const nombreDeFichero = (cuando, quienId, aleatorio) => CARPETA_CAMBIOS + '/' + String(cuando).replace(/[-:.]/g, '') + '-' + String(quienId).replace(/[^A-Za-z0-9]/g, '') + '-' + aleatorio + '.json';

/* Guarda un cambio y comprueba que quedó escrito leyéndolo de vuelta. Devuelve { ok: true, cambio } o { ok: false, error }: si no es ok, NO está guardado. */
export async function guardarCambio(fs, dir, cambio, ahora, aleatorio) {
  const cuando = ahora || new Date().toISOString(), rnd = aleatorio || aleatorioDe();
  const c = Object.assign({}, cambio, { cuando: cuando });
  const ruta = nombreDeFichero(cuando, c.quien && c.quien.id, rnd), texto = JSON.stringify(c, null, 2) + '\n';
  try {
    await fs.escribirTexto(dir, ruta, texto);
    if ((await fs.leerTexto(dir, ruta)) !== texto) return { ok: false, error: 'No se ha podido comprobar lo guardado.' };
  } catch (e) { return { ok: false, error: 'No se ha podido escribir en la carpeta de la app.' }; }
  return { ok: true, cambio: Object.assign({}, c, { _fichero: ruta }) };
}

/* Lee todos los cambios guardados. Devuelve { cambios, ilegibles } (los que no se pueden leer se cuentan, no se esconden). Sin carpeta `cambios` todavía, no hay ninguno. */
export async function leerCambios(fs, dir) {
  let nombres;
  try { nombres = await fs.listarNombres(dir, CARPETA_CAMBIOS); } catch (e) { if (e && e.name === 'NotFoundError') return { cambios: [], ilegibles: 0 }; throw e; }
  const cambios = []; let ilegibles = 0;
  for (const n of nombres.filter((x) => /\.json$/.test(x)).sort()) {
    try {
      const t = await fs.leerTexto(dir, CARPETA_CAMBIOS + '/' + n);
      if (!t.trim()) continue; // un guardado que falló a medias deja el fichero vacío: no es ningún cambio
      const c = JSON.parse(t);
      if (!c || !c.tipo || (!c.idEscolar && !SIN_ALUMNO.includes(c.tipo))) throw new Error('mal');
      c._fichero = CARPETA_CAMBIOS + '/' + n; cambios.push(c);
    } catch (e) { ilegibles++; }
  }
  return { cambios: cambios, ilegibles: ilegibles };
}

/* Quien escribe en las fichas: junta carpeta, persona, curso y reglas. Guarda en memoria los cambios para no releer la carpeta a cada paso. */
export function crearEscritor({ fs, dir, R, quien, curso }) {
  let cambios = [], ilegibles = 0, hecho = false, rehecho = null;
  const base = (tipo, id) => ({ tipo: tipo, idEscolar: String(id), cursoEscolar: curso, quien: { id: String(quien.id), nombre: quien.nombre } });
  const estado = () => (rehecho = rehecho || R.rehacer(cambios, curso));
  const notaDe = (id, notaId) => R.estadoDe(estado(), id).notas.find((n) => n.id === notaId);
  async function guardar(c, cuando, rnd) { const r = await guardarCambio(fs, dir, c, cuando, rnd); if (r.ok) { cambios.push(r.cambio); rehecho = null; } return r; }
  const fallo = (e) => ({ ok: false, error: e.message });
  return {
    async cargar() { const l = await leerCambios(fs, dir); cambios = l.cambios; ilegibles = l.ilegibles; hecho = true; rehecho = null; return { ilegibles: ilegibles }; },
    cargado: () => hecho,
    ilegibles: () => ilegibles,
    estadoDe: (id) => R.estadoDe(estado(), id),
    async anadirNota(id, texto) {
      let t; try { t = R.textoDeNota(texto); } catch (e) { return fallo(e); }
      const cuando = new Date().toISOString(), rnd = aleatorioDe();
      return guardar(Object.assign(base('nota', id), { notaId: R.idDeNota(cuando, quien.id, rnd), texto: t }), cuando, rnd);
    },
    async corregirNota(id, notaId, texto) {
      let t; try { t = R.textoCorregido(notaDe(id, notaId), texto, quien); } catch (e) { return fallo(e); }
      return guardar(Object.assign(base('nota-corregida', id), { notaId: notaId, texto: t }));
    },
    async borrarNota(id, notaId) {
      try { if (!R.puedeBorrar(notaDe(id, notaId), quien)) return { ok: true }; } catch (e) { return fallo(e); }
      return guardar(Object.assign(base('nota-borrada', id), { notaId: notaId }));
    },
    /* El texto de las hojas de pendientes (sin alumno): `textos` = { clave: texto } de lo que se ha cambiado respecto al de partida. */
    textoHojas: () => R.textoDeHojas(cambios, curso),
    async guardarTextoHojas(textos) {
      let t; try { t = R.textosDeHojas(textos); } catch (e) { return fallo(e); }
      return guardar({ tipo: 'texto-hojas', cursoEscolar: curso, quien: { id: String(quien.id), nombre: quien.nombre }, textos: t });
    },
    /* Las consultas guardadas de Estadísticas (sin alumno). `consulta` ya viene validada y limpia (reglas/estadisticas-consultas.js); `sustituyeId`: el número de la que reemplaza ('' = nueva). */
    consultas: () => R.consultasDe(cambios),
    async guardarConsulta(nombre, definicion, sustituyeId) {
      const cuando = new Date().toISOString(), rnd = aleatorioDe(), id = sustituyeId || R.idDeConsulta(cuando, quien.id, rnd);
      return guardar({ tipo: 'consulta', cursoEscolar: curso, quien: { id: String(quien.id), nombre: quien.nombre }, consultaId: id, nombre: nombre, definicion: definicion }, cuando, rnd);
    },
    async borrarConsulta(id) { return guardar({ tipo: 'consulta-borrada', cursoEscolar: curso, quien: { id: String(quien.id), nombre: quien.nombre }, consultaId: id }); },
    async marca(id, campo, valor) {
      try { R.marcaNueva(campo, valor, null); } catch (e) { return fallo(e); }
      return guardar(Object.assign(base('marca', id), { campo: campo, valor: !!valor }));
    }
  };
}
