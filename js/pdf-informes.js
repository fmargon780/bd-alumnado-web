/* Los informes por unidad, dibujados en el navegador con jsPDF y su plugin de tablas (js/lib/). Forma de `docs/pantallas/170.html` de la app de hoy: A4 vertical; arriba el membrete a la izquierda y, a su derecha,
   la leyenda (solo lo que explican las columnas de esa unidad y las siglas que salen); después el título, la unidad y «N alumnos · fecha»; la tabla con toda la letra en negro y el número de página.
   Solo el definitivo: con membrete y sin interrogantes («?» sale como casilla en blanco). Pura y sin red: no guarda nada y no mira la hora ni la carpeta (la fecha y el membrete llegan de fuera). */
const A4 = { ancho: 595.28, alto: 841.89 }, MARGEN = 30, LEY_X = 332, LEY_ANCHO = 233, MEMBRETE_ANCHO = 280, MEMBRETE_ALTO_MAX = 56, LETRA = 7, SIN_DATO = '?';
const formato = (mime) => (/png/i.test(mime) ? 'PNG' : /jpe?g/i.test(mime) ? 'JPEG' : /webp/i.test(mime) ? 'WEBP' : /gif/i.test(mime) ? 'GIF' : 'PNG');

/* Las columnas a su ancho de folio: lo que Google reparte en 707 puntos aquí se reparte en lo que cabe entre márgenes. */
function anchosEscalados(d) {
  const total = d.anchoNumeracion + d.anchos.reduce((s, x) => s + x, 0), f = (A4.ancho - 2 * MARGEN) / Math.max(1, total), cs = { 0: { cellWidth: d.anchoNumeracion * f, halign: 'center' } };
  d.anchos.forEach((a, i) => { cs[i + 1] = { cellWidth: a * f }; if (a <= 46) cs[i + 1].halign = 'center'; });
  return cs;
}

/* dd/mm/yyyy de una fecha, en la hora de Madrid. */
export function fechaCorta(x) {
  const d = x instanceof Date ? x : new Date(x);
  return isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}

/* Dibuja un informe en `doc`, empezando en su página actual (quien llama ya añadió la hoja nueva si hacía falta). `o`: { datos (una unidad de reglas/informe.js), fecha, membrete, hojas (interno) }.
   Devuelve { paginas, sinMembrete }. Las páginas que usa son las últimas del documento. */
export function dibujar(doc, o) {
  const d = o.datos, desde = doc.internal.getNumberOfPages();
  let sinMembrete = false;
  doc.setTextColor(0); doc.setDrawColor(0);
  if (o.membrete && o.membrete.bytes) {
    try {
      const p = doc.getImageProperties(o.membrete.bytes); let h = MEMBRETE_ANCHO * (p.height / p.width), w = MEMBRETE_ANCHO;
      if (h > MEMBRETE_ALTO_MAX) { w = w * MEMBRETE_ALTO_MAX / h; h = MEMBRETE_ALTO_MAX; }
      doc.addImage(o.membrete.bytes, formato(o.membrete.mime), MARGEN, 20, w, h);
    } catch (e) { sinMembrete = true; }
  } else sinMembrete = true;
  const ley = d.leyenda || {}, partes = [ley.definitivo].concat(ley.siglas || []).filter(Boolean);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(5.4);
  const lineas = doc.splitTextToSize(partes.join('  '), LEY_ANCHO);
  lineas.forEach((l, i) => doc.text(l, LEY_X, 26 + i * 6.8));
  const y = Math.max(92, 26 + lineas.length * 6.8 + 12);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('INFORME-RESUMEN DEL GRUPO:', MARGEN + 25, y);
  doc.setFontSize(15); doc.text(String(d.unidad), MARGEN + 325, y);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.text(d.n + ' alumnos · ' + o.fecha + (o.hojas > 1 ? ' · ' + o.hojas + ' hojas' : ''), A4.ancho - MARGEN, y, { align: 'right' });
  const cuerpo = d.filas.map((f) => f.map((v, k) => { const t = String(v === null || v === undefined ? '' : v); return k > 0 && t.trim() === SIN_DATO ? '' : t; }));
  cuerpo.push(d.filas.length ? d.filas[0].map(() => '') : ['']);   // una fila en blanco al final, como en la pantalla de prueba
  doc.autoTable({ startY: y + 6, margin: { left: MARGEN, right: MARGEN, bottom: 30 }, theme: 'grid', head: [[''].concat(d.rotulos)], body: cuerpo,
    styles: { font: 'helvetica', fontSize: LETRA, cellPadding: 2.5, lineColor: [120, 120, 120], lineWidth: 0.4, textColor: 0, valign: 'middle' },
    headStyles: { fillColor: false, textColor: 0, fontStyle: 'bold', halign: 'center' }, bodyStyles: { textColor: 0 }, columnStyles: anchosEscalados(d) });
  const hasta = doc.internal.getNumberOfPages(), paginas = hasta - desde + 1;
  if (paginas > 1 && !o.hojas) {   // la cabecera dice cuántas hojas son: se borran y se vuelven a dibujar
    for (let i = hasta; i >= desde; i--) doc.deletePage(i);
    doc.addPage();
    return dibujar(doc, Object.assign({}, o, { hojas: paginas }));
  }
  for (let i = desde; i <= hasta; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(0); doc.text(String(i - desde + 1), A4.ancho - MARGEN, A4.alto - 22, { align: 'right' }); }
  doc.setPage(hasta);
  return { paginas, sinMembrete };
}

/* Un informe solo, en su PDF. `o`: { datos, fecha, membrete, jsPDF (opcional, para probar) }. Devuelve { bytes: Uint8Array, paginas, sinMembrete }. Lanza si no ha cargado la biblioteca. */
export function hacer(o) {
  const J = o.jsPDF || (globalThis.jspdf && globalThis.jspdf.jsPDF);
  if (!J) throw new Error('No ha cargado la biblioteca de PDF.');
  const doc = new J({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true }), r = dibujar(doc, o);
  return { bytes: new Uint8Array(doc.output('arraybuffer')), paginas: r.paginas, sinMembrete: r.sinMembrete };
}
