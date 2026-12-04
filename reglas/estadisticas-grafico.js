/* El gráfico de una tabla de Estadísticas, como texto SVG: barras (una por fila y una serie por columna) o sectores (un número de alumnos repartido por filas). Solo hace cuentas y texto: recibe la tabla
   (reglas/estadisticas.js, `calcular`) y no sabe de pantallas ni de PDF. Copiado de `JsEstadisticasGrafico.html` de la app de hoy. Devuelve { svg, ancho, alto, nota, aviso, titulo }: con `aviso`, no hay svg. */
export const COLORES = ['#2a5d9f', '#c2571a', '#2f8455', '#8a4fa3', '#a37d00', '#5b6675'];
export const MAX_BARRAS = 30;
const num = (v) => (typeof v === 'number' ? v : 0);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const corta = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const FAM = 'font-family="Arial,Helvetica,sans-serif"';
const cifra = (v, tipo) => (v === 'sin dato' ? v : v === null || v === undefined ? '–' : tipo === 'porcentaje' ? Number(v).toFixed(1).replace('.', ',') + ' %' : tipo === 'media' ? Number(v).toFixed(2).replace('.', ',') : String(v));

/* Los sectores reparten un número de alumnos (los de la casilla o los que cumplen una condición). */
export const sectoresValidos = (calculo) => !!calculo && (calculo.tipo === 'alumnos' || calculo.tipo === 'distintos' || calculo.tipo === 'cumplen');

export function grafico(res, g) {
  const nc = res.calculos.length, out = { svg: '', ancho: 0, alto: 0, nota: '', aviso: '', titulo: '' };
  if (!nc || res.columnaDemasiada) { out.aviso = 'No hay una tabla que pintar.'; return out; }
  const ic = g && g.calculo >= 0 && g.calculo < nc ? g.calculo : 0, tipo = g && g.tipo === 'sectores' ? 'sectores' : 'barras', calculo = res.calculos[ic];
  out.titulo = calculo.etiqueta;
  let hojas = res.filas.filter((f) => f.tipo === 'hoja');
  if (!hojas.length) hojas = [{ camino: ['Total'], celdas: res.total.celdas }];
  if (hojas.length > MAX_BARRAS) { out.nota = 'Se pintan las ' + MAX_BARRAS + ' primeras de ' + hojas.length + ', en el orden de la tabla.'; hojas = hojas.slice(0, MAX_BARRAS); }
  const series = res.columnas.length > 1 ? res.columnas.slice(0, -1) : [null], etiqueta = (f) => f.camino.join(' · ');
  if (tipo === 'sectores') {
    if (!sectoresValidos(calculo)) { out.aviso = 'Los sectores reparten un número de alumnos. Elige un cálculo de número, o cambia a barras.'; return out; }
    const it = (res.columnas.length - 1) * nc + ic;
    let total = 0, ang = -Math.PI / 2, trozos = '', leyenda = '', n = 0;
    hojas.forEach((f) => { total += num(f.celdas[it]); });
    hojas.forEach((f, i) => {
      const v = num(f.celdas[it]), fin = ang + (total ? v / total : 0) * 2 * Math.PI, color = COLORES[i % COLORES.length];
      if (v > 0 && v === total) trozos += '<circle class="sector" cx="110" cy="110" r="104" fill="' + color + '"/>';
      else if (v > 0) trozos += '<path class="sector" d="M110 110 L' + (110 + 104 * Math.cos(ang)).toFixed(1) + ' ' + (110 + 104 * Math.sin(ang)).toFixed(1) + ' A104 104 0 ' + (fin - ang > Math.PI ? 1 : 0) + ' 1 ' + (110 + 104 * Math.cos(fin)).toFixed(1) + ' ' + (110 + 104 * Math.sin(fin)).toFixed(1) + ' Z" fill="' + color + '"/>';
      leyenda += '<rect class="ley" x="250" y="' + (10 + n * 20) + '" width="11" height="11" fill="' + color + '"/><text x="268" y="' + (20 + n * 20) + '" font-size="12" fill="#1c2430" ' + FAM + '>' + esc(corta(etiqueta(f), 40)) + ': ' + esc(cifra(f.celdas[it], calculo.tipo)) + (total ? ' (' + (v / total * 100).toFixed(1).replace('.', ',') + ' %)' : '') + '</text>';
      n++; ang = fin;
    });
    out.ancho = 700; out.alto = Math.max(230, 20 + n * 20);
    out.svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + out.ancho + ' ' + out.alto + '" width="' + out.ancho + '" height="' + out.alto + '" role="img" aria-label="Gráfico de sectores: ' + esc(out.titulo) + '"><rect width="100%" height="100%" fill="#ffffff"/>' + trozos + leyenda + '</svg>';
    return out;
  }
  let max = 0, y = res.columnas.length > 1 ? 26 : 6, cuerpo = '', ley = '';
  const anchoEt = 190, anchoMax = 560, hBarra = 14, hueco = 10, col = (s, a) => (s === null ? res.columnas.length - 1 : a) * nc + ic;
  hojas.forEach((f) => series.forEach((s, a) => { const v = num(f.celdas[col(s, a)]); if (v > max) max = v; }));
  if (res.columnas.length > 1) { let x = anchoEt; series.forEach((s, a) => { ley += '<rect class="ley" x="' + x + '" y="4" width="11" height="11" fill="' + COLORES[a % COLORES.length] + '"/><text x="' + (x + 16) + '" y="14" font-size="12" fill="#1c2430" ' + FAM + '>' + esc(s) + '</text>'; x += 28 + String(s).length * 6.4; }); }
  hojas.forEach((f) => {
    const alto = series.length * (hBarra + 2);
    cuerpo += '<text class="etiqueta" x="' + (anchoEt - 8) + '" y="' + (y + alto / 2 + 4) + '" font-size="12" text-anchor="end" fill="#1c2430" ' + FAM + '>' + esc(corta(etiqueta(f), 30)) + '</text>';
    series.forEach((s, a) => {
      const v = f.celdas[col(s, a)], w = max && num(v) ? Math.max(1.5, num(v) / max * anchoMax) : 0, yy = y + a * (hBarra + 2);
      cuerpo += '<rect class="barra" x="' + anchoEt + '" y="' + yy + '" width="' + w.toFixed(1) + '" height="' + hBarra + '" fill="' + COLORES[a % COLORES.length] + '"/><text class="valor" x="' + (anchoEt + w + 5).toFixed(1) + '" y="' + (yy + hBarra - 3) + '" font-size="11" fill="#1c2430" ' + FAM + '>' + esc(cifra(v, calculo.tipo)) + '</text>';
    });
    y += alto + hueco;
  });
  out.ancho = anchoEt + anchoMax + 80; out.alto = y + 4;
  out.svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + out.ancho + ' ' + out.alto + '" width="' + out.ancho + '" height="' + out.alto + '" role="img" aria-label="Gráfico de barras: ' + esc(out.titulo) + '"><rect width="100%" height="100%" fill="#ffffff"/>' + ley + cuerpo + '</svg>';
  return out;
}
