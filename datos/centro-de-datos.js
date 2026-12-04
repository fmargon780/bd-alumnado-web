/* Leer el Centro de datos (docs/CONTRATO.md). Solo lee. Recibe la carpeta (un «handle») y las funciones de leer: no abre nada por su cuenta.
   Devuelve siempre { estado, mensaje?, ... } con estado 'ok' | 'nuevo' | 'ocupado' | 'sin-indice' | 'sin-alumnado' | 'huella'. */
export const CONTRATO_QUE_CONOZCO = 2;

async function sha256(bytes) {
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(h)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
}

/* La parte `actuales` del curso de hoy (o, si aún no está, la más nueva) y la de `antiguos`. */
export function elegirPartes(indice) {
  const hechos = (indice.hechos || []).filter(function (h) { return h.conjunto === 'alumnado'; });
  const actuales = hechos.filter(function (h) { return h.parte === 'actuales'; });
  const año = function (c) { const n = parseInt(String(c).slice(0, 2), 10); return n < 80 ? 2000 + n : 1900 + n; };
  actuales.sort(function (a, b) { return año(b.cursoEscolar) - año(a.cursoEscolar); });
  const deHoy = actuales.filter(function (h) { return h.cursoEscolar === indice.cursoActual; })[0] || actuales[0] || null;
  return { actuales: deHoy, antiguos: hechos.filter(function (h) { return h.parte === 'antiguos'; })[0] || null, reservado: hechos.filter(function (h) { return h.parte === 'reservado'; })[0] || null };
}

async function abrirParte(lector, entrada) {
  const bytes = await lector.bytes(entrada.ruta);
  if (entrada.huella && (await sha256(bytes)) !== entrada.huella) throw Object.assign(new Error('huella'), { huella: true });
  return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}

/* `lector` = { json(ruta), bytes(ruta) } sobre la carpeta del Centro de datos. */
export async function leerCentro(lector) {
  let indice;
  try { indice = await lector.json('indice.json'); } catch (e) { return { estado: 'sin-indice', mensaje: 'No encuentro indice.json: ¿es la carpeta «CENTRO DE DATOS»?' }; }
  if (typeof indice.contrato === 'number' && indice.contrato > CONTRATO_QUE_CONOZCO) return { estado: 'nuevo', mensaje: 'El Centro de datos es más nuevo que esta aplicación. No toco nada.' };
  if (indice.ocupado) return { estado: 'ocupado', mensaje: 'El Centro de datos está ordenando sus ficheros. Vuelve a abrir esto en un momento.' };
  const { actuales, antiguos } = elegirPartes(indice);
  if (!actuales) return { estado: 'sin-alumnado', mensaje: 'El Centro de datos todavía no tiene el alumnado preparado.', indice };
  try {
    const pa = await abrirParte(lector, actuales);
    const pn = antiguos ? await abrirParte(lector, antiguos) : { registros: [] };
    return { estado: 'ok', indice, cursoActual: indice.cursoActual || actuales.cursoEscolar, cursoDeLosActuales: actuales.cursoEscolar,
      actuales: pa.registros || [], antiguos: pn.registros || [], avisos: (pa.avisos || []).concat(pn.avisos || []), hecho: actuales.hecho || pa.generado || '', alDia: actuales.alDia !== false && (!antiguos || antiguos.alDia !== false) };
  } catch (e) {
    if (e && e.huella) return { estado: 'huella', mensaje: 'Un fichero del Centro de datos no coincide con su índice. Se está poniendo al día: vuelve a abrir esto en un minuto.' };
    return { estado: 'sin-alumnado', mensaje: 'No he podido leer el alumnado del Centro de datos.' };
  }
}

/* «2026-12-02T10:30:00+01:00» → «2 dic 2026, 10:30». */
export function fechaLegible(iso) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(String(iso || ''));
  if (!m) return '';
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return (+m[3]) + ' ' + meses[+m[2] - 1] + ' ' + m[1] + ', ' + m[4] + ':' + m[5];
}

/* La situación familiar reservada de UN alumno (hecho/alumnado/reservado.json). Se lee al abrir una ficha (solo el sí o no del aviso de custodia) y al abrir el apartado; el resultado no se guarda en
   ninguna parte: quien llama lo usa y lo tira. Devuelve { estado: 'ok' | 'sin-parte' | 'huella' | 'error', registro?, faltanColumnas? }; `registro` es undefined si el alumno no sale en el fichero. */
export async function leerReservado(lector, indice, id) {
  const entrada = elegirPartes(indice || {}).reservado;
  if (!entrada) return { estado: 'sin-parte' };
  try {
    const parte = await abrirParte(lector, entrada);
    const reg = (parte.registros || []).filter(function (r) { return String(r.id) === String(id); })[0];
    return { estado: 'ok', registro: reg, faltanColumnas: parte.faltanColumnas || [] };
  } catch (e) { return { estado: e && e.huella ? 'huella' : 'error' }; }
}
