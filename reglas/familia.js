/* La familia de un alumno: los tutores legales y la situación familiar reservada (custodia, familia numerosa y domicilio). Solo hace cuentas: recibe lo que da el Centro de datos
   y devuelve textos. Copiada de SituacionFamiliar.gs y de la ficha de la app de hoy. La situación familiar es un dato reservado: no sale en ningún listado ni documento. */
const normalizar = (t) => String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/* Los tutores legales, uno por línea: «Nombre Apellidos · teléfono / móvil · correo». `conContactos` es falso en la ficha corta de un antiguo alumno (solo el nombre y el teléfono). */
export function tutoresDe(tutores, conContactos) {
  return (Array.isArray(tutores) ? tutores : []).map(function (t) {
    const nombre = [t.nombre, t.apellido1, t.apellido2].filter(Boolean).join(' ');
    return nombre + (t.telefono ? ' · ' + t.telefono : '') + (conContactos && t.movil && t.movil !== t.telefono ? ' / ' + t.movil : '') + (conContactos && t.correo ? ' · ' + t.correo : '');
  }).filter(Boolean);
}

/* Séneca escribe en mayúsculas: «COMPARTIDA» → «Compartida»; con nombre propio (domicilio): cada palabra con mayúscula salvo partículas. */
export function capitaliza(texto, comoNombre) {
  const t = String(texto === null || texto === undefined ? '' : texto).replace(/\s+/g, ' ').trim();
  if (!t || t !== t.toUpperCase()) return t;
  const bajo = t.toLowerCase(), letra = /[a-záéíóúüñ]/;
  if (!comoNombre) return bajo.replace(letra, (l) => l.toUpperCase());
  const particulas = ['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a'];
  return bajo.split(' ').map((p, i) => ((i > 0 && particulas.indexOf(p) !== -1) ? p : p.replace(letra, (l) => l.toUpperCase()))).join(' ');
}

/* «Calle Mayor 3, 14500 Puente Genil»; la provincia solo si es otra que la del centro (`provinciaCentro`; sin saberla, no se pone). */
export function domicilioDe(direccion, cp, localidad, provincia, provinciaCentro) {
  const calle = capitaliza(direccion, true);
  const sitio = [String(cp || '').trim(), capitaliza(localidad, true)].filter(Boolean).join(' ');
  const prov = capitaliza(provincia, true);
  const conProv = prov && provinciaCentro && (!calle && !sitio || normalizar(prov) !== normalizar(provinciaCentro));
  const lugar = conProv ? (sitio ? sitio + ' (' + prov + ')' : prov) : sitio;
  return [calle, lugar].filter(Boolean).join(', ');
}

/* El aviso de custodia: verdadero con cualquier cosa que no sea «compartida», «conjunta» o «ambos». En blanco, falso. */
export function custodiaAvisa(texto) {
  const t = normalizar(texto);
  return !!t && t.indexOf('compartid') === -1 && t.indexOf('conjunt') === -1 && t.indexOf('ambos') === -1;
}

/* Lo que enseña el apartado «Situación familiar»: { hayFichero, custodia: { trae, texto }, familiaNumerosa: { trae, texto }, domicilio: { trae, texto }, avisoCustodia }.
   `reservado`: el registro del fichero reservado de ese alumno ({ id, datos: { custodia?, familiaNumerosa?, avisoCustodia } }) o nada; `faltan`: sus `faltanColumnas`;
   `ficha`: los datos del alumno (domicilio, codigoPostal, localidad, provincia). «trae» falso = el fichero de Séneca no trae esa columna; texto '' = «No consta». */
export function situacionDe(reservado, faltan, ficha, provinciaCentro) {
  if (reservado === undefined) return { hayFichero: false };
  const d = (reservado && reservado.datos) || {}, f = ficha || {}, fal = Array.isArray(faltan) ? faltan : [];
  return { hayFichero: true,
    custodia: { trae: fal.indexOf('custodia') === -1, texto: capitaliza(d.custodia, false) },
    familiaNumerosa: { trae: fal.indexOf('familiaNumerosa') === -1, texto: capitaliza(d.familiaNumerosa, false) },
    domicilio: { trae: true, texto: domicilioDe(f.domicilio, f.codigoPostal, f.localidad, f.provincia, provinciaCentro) },
    avisoCustodia: d.avisoCustodia === true };
}
