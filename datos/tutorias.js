/* Leer del Centro de datos quién es el tutor de cada unidad (conjunto `tutorias`, docs/CONTRATO.md) y, de su ficha de personal, si se sabe el sexo. Solo lee. `lector` = { json(ruta), bytes(ruta) } sobre la carpeta del Centro de datos.
   Devuelve { estado: 'ok', hoy, registros, sexoPorId } | { estado: 'sin-parte' | 'error' }. No se guarda: se usa y se tira. */
async function sha256(bytes) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map((b) => ('0' + b.toString(16)).slice(-2)).join(''); }
async function abrirParte(lector, entrada) {
  const bytes = await lector.bytes(entrada.ruta);
  if (entrada.huella && (await sha256(bytes)) !== entrada.huella) throw new Error('huella');
  return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}
const deCurso = (indice, conjunto) => {
  const partes = (indice.hechos || []).filter((h) => h.conjunto === conjunto && h.parte === 'curso');
  return partes.filter((h) => h.cursoEscolar === indice.cursoActual)[0] || partes.slice().sort((a, b) => (a.cursoEscolar < b.cursoEscolar ? 1 : -1))[0] || null;
};
export async function leerTutorias(lector, indice) {
  const entrada = deCurso(indice || {}, 'tutorias');
  if (!entrada) return { estado: 'sin-parte' };
  try {
    const parte = await abrirParte(lector, entrada), sexoPorId = {};
    const per = deCurso(indice, 'personal');
    if (per) { try { (await abrirParte(lector, per)).registros.forEach((r) => { const s = r.datos && (r.datos.sexo || r.datos.genero); if (s) sexoPorId[String(r.id)] = s; }); } catch (e) { /* sin personal: se muestran las dos formas */ } }
    return { estado: 'ok', hoy: String(parte.hoy || ''), registros: parte.registros || [], sexoPorId: sexoPorId };
  } catch (e) { return { estado: 'error' }; }
}
