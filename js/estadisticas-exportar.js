/* El PDF y el Excel de una tabla de Estadísticas, hechos en el navegador con jsPDF y exceljs (js/lib/). Copiado de `web/estadisticas-exportar.js` de la app de hoy (la tabla centrada y con el ancho justo de cada columna,
   la letra de 12 a 6,5 según quepa, vertical o apaisado, y el gráfico debajo si se pidió) pero sin pantalla ni globales: recibe la tabla ya aplanada (reglas/estadisticas.js, `matriz`) y la cabecera, y devuelve los bytes.
   Ni en el PDF ni en el Excel hay teléfonos ni situación familiar: solo salen los datos del catálogo (reglas/estadisticas-catalogo.js). La segunda hoja del Excel lleva los nombres de los alumnos de la tabla. */
export const PDF = { margen: 12, fuenteMax: 12, fuenteBase: 9, fuenteMin: 6.5 };
const LIBS = { pdf: ['js/lib/jspdf.umd.min.js', 'js/lib/jspdf.plugin.autotable.min.js'], excel: ['js/lib/exceljs.min.js'] };
const promesas = {};

/* Carga las bibliotecas de `tipo` ('pdf' | 'excel') una sola vez, en orden (el plugin de tablas necesita ya jsPDF). */
export function cargarLibs(documento, version, tipo) {
  const uno = (ruta) => {
    if (!promesas[ruta]) promesas[ruta] = new Promise((ok, mal) => { const s = documento.createElement('script'); s.src = ruta + '?v=' + version; s.async = true; s.onload = () => ok(); s.onerror = () => { delete promesas[ruta]; s.remove(); mal(new Error('no ha cargado ' + ruta)); }; documento.head.appendChild(s); });
    return promesas[ruta];
  };
  return LIBS[tipo].reduce((p, r) => p.then(() => uno(r)), Promise.resolve());
}
/* { fecha: '2026-12-03', texto: '03/12/2026 10:15' } en la hora de Madrid. */
export function fechaHora(ahora) {
  const p = {}; new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(ahora).forEach((x) => { p[x.type] = x.value; });
  return { fecha: p.year + '-' + p.month + '-' + p.day, texto: p.day + '/' + p.month + '/' + p.year + ' ' + p.hour + ':' + p.minute };
}
/* «Estadística - <nombre> - <curso> - <fecha>.pdf» */
export function nombreFichero(titulo, curso, fecha, extension) {
  const nombre = String(titulo || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80) || 'sin guardar';
  return 'Estadística - ' + nombre + ' - ' + String(curso).replace(/[\\/:*?"<>|]+/g, '-') + ' - ' + fecha + '.' + extension;
}
export function descargar(documento, bytes, nombre, mime) {
  const w = documento.defaultView, a = documento.createElement('a');
  a.href = w.URL.createObjectURL(new w.Blob([bytes], { type: mime })); a.download = nombre; a.style.display = 'none'; documento.body.appendChild(a); a.click();
  const u = a.href; setTimeout(() => { w.URL.revokeObjectURL(u); a.remove(); }, 4000);
}

/* Ancho de cada columna con una letra dada: lo mayor entre su contenido y su cabecera (en un renglón, o en dos con el corte que deja más estrecho el renglón más largo). */
function anchos(doc, m, fuente, dos) {
  doc.setFont('helvetica', 'bold'); doc.setFontSize(fuente);
  const pad = fuente / 6, extra = 2 * pad + 1, titulos = [];
  const w = m.titulos.map((t, j) => {
    let cont = 0; const texto = String(t || '');
    m.cuerpo.forEach((f) => { const celda = j < m.nf ? ((f.tipo === 'hoja' || f.desde === j) && (f.tipo === 'hoja' || m.nf - f.desde === 1) ? f.etiquetas[j] : '') : f.valores[j - m.nf].texto; cont = Math.max(cont, doc.getTextWidth(String(celda || ''))); });
    const entera = doc.getTextWidth(texto), palabras = texto.split(/\s+/).filter(Boolean); let cab = entera, corte = texto;
    if (dos && entera > cont && palabras.length > 1) for (let k = 1; k < palabras.length; k++) { const s1 = palabras.slice(0, k).join(' '), s2 = palabras.slice(k).join(' '), x = Math.max(doc.getTextWidth(s1), doc.getTextWidth(s2)); if (x < cab) { cab = x; corte = s1 + '\n' + s2; } }
    titulos.push(corte); return Math.max(cont, cab) + extra;
  });
  let c0 = m.nf;   // el rótulo de un grupo de columnas va en un renglón: si es más ancho que sus columnas, lo que falta se reparte a partes iguales
  (m.grupos || []).forEach((g) => { const falta = doc.getTextWidth(g.texto) + extra; let suma = 0; for (let i = c0; i < c0 + g.span; i++) suma += w[i]; if (falta > suma) for (let i = c0; i < c0 + g.span; i++) w[i] += (falta - suma) / g.span; c0 += g.span; });
  return { anchos: w, titulos: titulos, total: w.reduce((s, x) => s + x, 0), pad: pad };
}

/* Dibuja todo menos los números de página. Con `img` null no pone el dibujo (sirve para contar hojas). */
function dibujar(doc, m, cab, plan, graf, img) {
  const margen = PDF.margen, ancho = doc.internal.pageSize.getWidth(), alto = doc.internal.pageSize.getHeight(), cx = ancho / 2, f = plan.fuente;
  let y = margen;
  const lineas = (texto, tam, negrita) => { doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); const paso = tam * 0.3528 * 1.2; doc.splitTextToSize(texto, ancho - 2 * margen).forEach((l) => { y += paso; doc.text(l, cx, y, { align: 'center' }); }); y += 1.5; };
  if (cab.centro) lineas(cab.centro, Math.max(13, f + 3), true); lineas(cab.titulo, Math.max(11, f + 1), true);
  lineas((cab.curso.indexOf(',') === -1 ? 'Curso escolar ' : 'Cursos escolares ') + cab.curso + ' · ' + cab.cuando, Math.max(9, f - 2), false); lineas('Se incluye: ' + cab.incluye, Math.max(9, f - 2), false); y += 1;
  const head = [];
  if (m.grupos) { const r1 = [{ content: '', colSpan: m.nf }]; m.grupos.forEach((g) => r1.push({ content: g.texto, colSpan: g.span, styles: { halign: 'center' } })); head.push(r1); }
  head.push(plan.titulos.map((t, j) => ({ content: t, styles: { halign: j < m.nf ? 'left' : 'right' } })));
  const body = m.cuerpo.map((fi) => {
    const fila = [];
    if (fi.tipo === 'hoja') fi.etiquetas.forEach((e) => fila.push({ content: e })); else { for (let i = 0; i < fi.desde; i++) fila.push({ content: '' }); fila.push({ content: fi.etiquetas[fi.desde], colSpan: m.nf - fi.desde }); }
    fi.valores.forEach((v) => fila.push({ content: v.texto, styles: { halign: 'right' } }));
    if (fi.tipo !== 'hoja') fila.forEach((c) => { c.styles = Object.assign({ fontStyle: 'bold', fillColor: fi.tipo === 'total' ? [222, 228, 238] : [240, 243, 248] }, c.styles || {}); });
    return fila;
  });
  const columnas = {}; plan.anchos.forEach((w, j) => { columnas[j] = { cellWidth: w }; });
  const lado = Math.max(plan.cabe ? (ancho - plan.total) / 2 : 0, plan.cabe ? 0 : margen);
  doc.autoTable({ head: head, body: body, startY: y, theme: 'grid', showHead: 'everyPage', tableWidth: plan.total, margin: { left: lado, right: lado, top: margen, bottom: margen + 4 },
    styles: { font: 'helvetica', fontSize: f, cellPadding: plan.pad, lineColor: [200, 206, 214], lineWidth: 0.1, textColor: 30, overflow: 'visible' }, headStyles: { fillColor: [230, 236, 244], textColor: 30, fontStyle: 'bold' }, columnStyles: columnas });
  if (graf) {   // el mismo dibujo que en pantalla, debajo de la tabla, centrado; si no cabe, en la página siguiente, entero
    let w = ancho - 2 * margen, h = w * graf.alto / graf.ancho; const tope = alto - 2 * margen - 12;
    if (h > tope) { h = tope; w = h * graf.ancho / graf.alto; }
    let y0 = doc.lastAutoTable.finalY + 8;
    if (y0 + h + 6 > alto - margen - 6) { doc.addPage(); y0 = margen + 4; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Gráfico: ' + graf.titulo + (graf.nota ? ' (' + graf.nota + ')' : ''), cx, y0, { align: 'center' });
    if (img) doc.addImage(img, 'PNG', (ancho - w) / 2, y0 + 3, w, h);
  }
}

/* El plan del PDF: 1) vertical, letra de 12 a 9,5, sin costar una hoja más que con letra 9; 2) letra de 9 a 6,5, vertical y si no apaisado; 3) si nada cabe, apaisado, 6,5, en dos renglones. */
export function planPdf(J, m, cab, graf) {
  const util = { portrait: 210 - 2 * PDF.margen, landscape: 297 - 2 * PDF.margen }, medida = new J({ unit: 'mm', format: 'a4' });
  const intento = (f, orient, dos) => { const a = anchos(medida, m, f, dos); return { fuente: f, orient: orient, dos: dos, anchos: a.anchos, titulos: a.titulos, total: a.total, pad: a.pad, cabe: a.total <= util[orient] }; };
  const paginas = (plan) => { const d = new J({ orientation: plan.orient, unit: 'mm', format: 'a4' }); dibujar(d, m, cab, plan, graf, null); return d.getNumberOfPages(); };
  const probar = (f, orientes) => { for (let i = 0; i < orientes.length; i++) for (let k = 0; k < 2; k++) { const p = intento(f, orientes[i], k === 1); if (p.cabe) return p; } return null; };
  const ref = probar(PDF.fuenteBase, ['portrait', 'landscape']);
  if (ref) {
    ref.paginas = paginas(ref);
    if (ref.orient === 'portrait') for (let f = PDF.fuenteMax; f > PDF.fuenteBase; f -= 0.5) { const v = probar(f, ['portrait']); if (v) { v.paginas = paginas(v); if (v.paginas <= ref.paginas) return v; } }
    return ref;
  }
  for (let g = PDF.fuenteBase - 0.5; g >= PDF.fuenteMin; g -= 0.5) { const w = probar(g, ['portrait', 'landscape']); if (w) { w.paginas = paginas(w); return w; } }
  const ultimo = intento(PDF.fuenteMin, 'landscape', true); ultimo.paginas = paginas(ultimo); return ultimo;
}
/* El PDF. `o`: { J (jsPDF), m (matriz), cab: { centro, titulo, curso, cuando, incluye }, graf (o null), imagen (PNG del gráfico, o null), forzar }. Devuelve { aviso: true } si es muy ancha para una hoja y no se forzó, o { bytes, paginas, plan }. */
export function hacerPdf(o) {
  const plan = planPdf(o.J, o.m, o.cab, o.graf);
  if (!plan.cabe && !o.forzar) return { aviso: true, plan: plan };
  const doc = new o.J({ orientation: plan.orient, unit: 'mm', format: 'a4', compress: true }), ancho = doc.internal.pageSize.getWidth(), alto = doc.internal.pageSize.getHeight();
  dibujar(doc, o.m, o.cab, plan, o.graf, o.imagen);
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) { doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text('Página ' + p + ' de ' + paginas, ancho - PDF.margen, alto - 6, { align: 'right' }); }
  return { bytes: new Uint8Array(doc.output('arraybuffer')), paginas: paginas, plan: plan };
}

/* El gráfico (texto SVG) como imagen PNG con fondo blanco: el PDF lleva imágenes, no dibujos. */
export function svgAImagen(documento, graf) {
  const w = documento.defaultView;
  return new Promise((ok, mal) => {
    const url = w.URL.createObjectURL(new w.Blob([graf.svg], { type: 'image/svg+xml;charset=utf-8' })), im = new w.Image();
    im.onload = () => { const c = documento.createElement('canvas'); c.width = graf.ancho * 2; c.height = graf.alto * 2; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); w.URL.revokeObjectURL(url); ok(c.toDataURL('image/png')); };
    im.onerror = () => { w.URL.revokeObjectURL(url); mal(new Error('no he podido dibujar el gráfico')); };
    im.src = url;
  });
}

/* El Excel. `o`: { ExcelJS, m (matriz), cab, P (reglas/estadisticas.js, `preparar`), res, usados (claves de datos de la consulta) }. Hoja 1: la tabla, con cifras de verdad (los porcentajes como %).
   Hoja 2: los alumnos de la tabla con los datos que usa la consulta. Devuelve { bytes }. */
export async function hacerExcel(o) {
  const { ExcelJS, m, cab, P, res } = o, wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Estadística'), negrita = { bold: true };
  if (cab.centro) ws.addRow([cab.centro]).font = { bold: true, size: 14 }; ws.addRow([cab.titulo]).font = { bold: true, size: 12 };
  ws.addRow([(cab.curso.indexOf(',') === -1 ? 'Curso escolar: ' : 'Cursos escolares: ') + cab.curso]); ws.addRow(['Fecha: ' + cab.cuando]); ws.addRow(['Se incluye: ' + cab.incluye]); ws.addRow([]);
  const relleno = (fila, color) => fila.eachCell({ includeEmpty: true }, (c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } }; });
  if (m.grupos) {
    const g = ws.addRow(Array(m.nf).fill('')); let col = m.nf + 1;
    m.grupos.forEach((x) => { g.getCell(col).value = x.texto; g.getCell(col).alignment = { horizontal: 'center' }; if (x.span > 1) ws.mergeCells(g.number, col, g.number, col + x.span - 1); col += x.span; });
    g.font = negrita; relleno(g, 'FFE6ECF4');
  }
  const t = ws.addRow(m.titulos); t.font = negrita; relleno(t, 'FFE6ECF4'); t.eachCell((c, n) => { c.alignment = { horizontal: n <= m.nf ? 'left' : 'right', wrapText: true }; });
  m.cuerpo.forEach((f) => {
    const fila = ws.addRow(f.etiquetas.concat(f.valores.map((v) => (v.v === null || v.v === undefined ? '–' : typeof v.v !== 'number' ? v.v : v.tipo === 'porcentaje' ? v.v / 100 : v.v))));
    f.valores.forEach((v, k) => { const c = fila.getCell(m.nf + 1 + k); c.alignment = { horizontal: 'right' }; if (typeof v.v !== 'number') return; c.numFmt = v.tipo === 'porcentaje' ? '0.0%' : v.tipo === 'media' ? '0.00' : Math.round(v.v) === v.v ? '0' : '0.00'; });
    if (f.tipo !== 'hoja') { fila.font = negrita; relleno(fila, f.tipo === 'total' ? 'FFDEE4EE' : 'FFF0F3F8'); }
  });
  for (let j = 1; j <= m.titulos.length; j++) ws.getColumn(j).width = j <= m.nf ? 30 : 18;
  const wa = wb.addWorksheet(P.conjunto === 'materias' ? 'Materias' : 'Alumnado'), aviso = wa.addRow(['Esta hoja lleva nombres de alumnos. No la reenvíes fuera del equipo directivo.']);
  aviso.font = { bold: true, color: { argb: 'FFB3261E' } };
  const usados = (o.usados || []).filter((k) => k !== 'unidad' && k !== 'cursoEscolar'), cabeza = wa.addRow(['Alumno/a', 'Unidad', 'Curso escolar'].concat(usados.map((k) => P.cat[k].c.etiqueta)));
  cabeza.font = negrita; relleno(cabeza, 'FFE6ECF4');
  const filas = res.ids.map((i) => P.alumnos[i]).sort((a, b) => String(a.u).localeCompare(String(b.u), 'es', { numeric: true }) || String(a.n).localeCompare(String(b.n), 'es'));
  filas.forEach((a) => wa.addRow([a.n, a.u, a.c === undefined ? '' : a.c].concat(usados.map((k) => { const v = a.v[P.cat[k].i]; return Array.isArray(v) ? v.join(', ') : v === null || v === undefined ? '' : v; }))));
  wa.views = [{ state: 'frozen', ySplit: 2 }]; wa.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2 + Math.max(filas.length, 1), column: 3 + usados.length } };
  wa.getColumn(1).width = 34; wa.getColumn(2).width = 14; wa.getColumn(3).width = 14; for (let q = 0; q < usados.length; q++) wa.getColumn(4 + q).width = 22;
  return { bytes: new Uint8Array(await wb.xlsx.writeBuffer()) };
}
