/* Leer `ALUMNADO-BD.json` del Centro de datos (clave `alumnado-bd`), solo para comparar las cifras con las de la app de hoy. Solo lee. `lector` = { json(ruta) }.
   Devuelve { estado: 'ok', alumnos, generado } | { estado: 'sin-fichero' | 'error' }. No se guarda: se usa y se tira. */
export async function leerAlumnadoDeHoy(lector, indice) {
  const e = ((indice && indice.listados) || []).filter(function (x) { return x.clave === 'alumnado-bd' && x.ruta; })[0];
  if (!e) return { estado: 'sin-fichero' };
  try {
    const j = await lector.json(e.ruta);
    if (!j || !Array.isArray(j.alumnos)) return { estado: 'error' };
    return { estado: 'ok', alumnos: j.alumnos, generado: j.generado || '' };
  } catch (x) { return { estado: 'error' }; }
}
