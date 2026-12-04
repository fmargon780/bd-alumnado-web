/* Los documentos de «Documentos» y «Imprimir juntos»: cuáles son, en qué orden salen dentro de una unidad y qué hay que dibujar para lo que se marca. Solo hace cuentas; no importa nada ni sabe de pantallas ni de PDF.
   `tipo`: 'informe' (un PDF por unidad), 'relacion' (un PDF por etapa) y 'enterado' | 'seguimiento' (un PDF por unidad de ESO con alumnado con pendientes). */
export const DOCUMENTOS = [
  { clave: 'ESO', tipo: 'informe', etapa: 'ESO', titulo: 'Informes por unidad (ESO)' },
  { clave: 'BACH', tipo: 'informe', etapa: 'BACH', titulo: 'Informes por unidad (Bachillerato)' },
  { clave: 'rel-ESO', tipo: 'relacion', etapa: 'ESO', titulo: 'Relación de pendientes de la ESO' },
  { clave: 'rel-BACH', tipo: 'relacion', etapa: 'BACH', titulo: 'Relación de pendientes de Bachillerato' },
  { clave: 'enterado', tipo: 'enterado', titulo: 'Hojas de enterado' },
  { clave: 'seguimiento', tipo: 'seguimiento', titulo: 'Hojas de seguimiento mensual de pendientes' }];

/* Las unidades que se pueden elegir: las de todos los documentos, sin repetir, las de ESO primero y las de Bachillerato después (como salen los informes). `porDocumento`: { clave: [unidad] }. */
export function unidadesParaJuntar(porDocumento) {
  const vistas = {}, sal = [];
  DOCUMENTOS.forEach((d) => (porDocumento[d.clave] || []).forEach((u) => { if (!vistas[u]) { vistas[u] = true; sal.push(u); } }));
  return sal;
}
/* Lo que se dibuja: una entrada por unidad marcada, con sus documentos marcados por orden (informe, relación, enterado, seguimiento). Una unidad que no lleva ninguno de los marcados no sale.
   `marcados`: [clave de documento]; `unidades`: [unidad]. Devuelve [{ unidad, docs: [clave] }]. */
export function planDeJuntos(porDocumento, marcados, unidades) {
  const eleg = {}; unidades.forEach((u) => { eleg[u] = true; });
  return unidadesParaJuntar(porDocumento).filter((u) => eleg[u]).map((u) => ({ unidad: u, docs: DOCUMENTOS.filter((d) => marcados.indexOf(d.clave) !== -1 && (porDocumento[d.clave] || []).indexOf(u) !== -1).map((d) => d.clave) })).filter((x) => x.docs.length);
}
