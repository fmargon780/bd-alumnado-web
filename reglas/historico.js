/* El histórico de cursos de un alumno, año a año, y las materias de cada año. Solo hace cuentas: recibe las matrículas y el expediente de Secundaria que da el Centro de datos y devuelve renglones.
   Copiado de Historico.gs (`historicoDeAlumno_`) de la app de hoy. Renglón: { a: año en que empieza el curso (2025), n: nivel («2º ESO»), u: unidad, c: centro (solo si es otro),
   r: resultado, t: texto de Séneca si no se sabe interpretar, d: 1 si se ha deducido, s: suspensas ('' si no se sabe), o: origen ('R' matrícula, 'E' expediente) }.
   Resultados (r): promociona, repite, titula, anulada, traslado, en_curso, otro, '?'. */
const NIVELES = ['1º ESO', '2º ESO', '3º ESO', '4º ESO', '1º BACH', '2º BACH'];
const normalizar = (t) => String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toLowerCase();

/* «2º de E.S.O.» → «2º ESO»; «1º de Bachillerato (…)» → «1º BACH»; cualquier otra cosa, tal cual (sin pasarse de largo). */
export function nivelDeTexto(texto) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  const eso = t.match(/^([1-4])\s*º?\s*(de\s+)?E\.?\s*S\.?\s*O\.?/i);
  if (eso) return eso[1] + 'º ESO';
  const bach = t.match(/^([12])\s*º?\s*(de\s+)?Bachiller/i);
  if (bach) return bach[1] + 'º BACH';
  return t.length > 40 ? t.slice(0, 40) : t;
}

const noCuenta = (r) => r.r === 'anulada' || r.r === 'traslado';

/* El resultado que dice «Estado Matrícula»: { r, t }. Vacío o «Matriculado» no es un resultado (es el año en marcha). Un texto desconocido se enseña tal cual. */
export function resultadoDeTexto(texto) {
  const norm = normalizar(texto);
  if (!norm || norm === 'matriculado') return { r: '', t: '' };
  if (norm === 'anulada') return { r: 'anulada', t: '' };
  if (norm === 'trasladada') return { r: 'traslado', t: '' };
  if (norm === 'promociona') return { r: 'promociona', t: '' };
  if (norm === 'repite') return { r: 'repite', t: '' };
  if (norm === 'obtiene titulo') return { r: 'titula', t: '' };
  return { r: 'otro', t: String(texto).trim() };
}

/* Los renglones de UN alumno, del año más reciente al más antiguo. `filas`: [{ ano, curso, unidad, estado }] (su `trayectoria`); `anoEnCurso`: 2026 para el curso 26-27;
   `expSec`: su `secundariaTrayectoria` [{ ano, curso ('1º'), centro, estado, suspensos }] o nada. */
export function historicoDeAlumno(filas, anoEnCurso, expSec) {
  const R = [];
  (filas || []).forEach(function (f) {
    const ano = parseInt(f.ano, 10);
    if (!ano) return;
    const x = resultadoDeTexto(f.estado);
    R.push({ a: ano, n: nivelDeTexto(f.curso), u: String(f.unidad || '').trim(), c: '', r: x.r, t: x.t, d: 0, s: '', o: 'R' });
  });
  (expSec || []).forEach(function (x) {
    const ano = parseInt(x.ano, 10);
    if (!ano) return;
    const resExp = resultadoDeTexto(x.estado);
    const propia = R.filter(function (r) { return r.a === ano && !noCuenta(r); })[0];
    const susp = x.suspensos === undefined || x.suspensos === null ? '' : x.suspensos;
    if (propia) {
      if (!propia.r && resExp.r && !noCuenta(resExp)) { propia.r = resExp.r; propia.t = resExp.t; }
      if (susp !== '') propia.s = susp;
      return;
    }
    R.push({ a: ano, n: x.curso ? x.curso + ' ESO' : '', u: '', c: String(x.centro || '').replace(/\s+/g, ' ').trim(), r: noCuenta(resExp) ? '' : resExp.r, t: noCuenta(resExp) ? '' : resExp.t, d: 0, s: susp, o: 'E' });
  });
  R.sort(function (x, y) { return x.a - y.a || (noCuenta(y) ? 1 : 0) - (noCuenta(x) ? 1 : 0); });
  const efectivos = R.filter(function (r) { return !noCuenta(r); });
  R.forEach(function (r) {
    if (r.r) return;
    if (r.a === anoEnCurso) { r.r = 'en_curso'; return; }
    const sig = efectivos.filter(function (q) { return q.a > r.a; })[0];
    const iActual = NIVELES.indexOf(r.n), iSig = sig ? NIVELES.indexOf(sig.n) : -1;
    if (sig && iActual !== -1 && iSig !== -1) {
      if (iSig === iActual) { r.r = 'repite'; r.d = 1; return; }
      if (iSig > iActual) { r.r = 'promociona'; r.d = 1; return; }
    }
    r.r = '?';
  });
  return R.sort(function (x, y) { return y.a - x.a || (noCuenta(y) ? 1 : 0) - (noCuenta(x) ? 1 : 0); });
}

/* Las materias de cada año, para el renglón que se despliega: { '2025': { o: 'expediente' | 'ev', m: [[materia, nota]] } }. El expediente manda sobre el cuaderno de notas.
   Las de pendientes de otro curso (`de`) no son del año. */
export function materiasPorAno(d, anoCurso) {
  const mh = {};
  (Array.isArray(d.secundariaNotas) ? d.secundariaNotas : []).forEach(function (f) {
    if (String(f.de || '').trim()) return;
    const k = String(parseInt(f.ano, 10));
    if (k === 'NaN') return;
    (mh[k] = mh[k] || { o: 'expediente', m: [] }).m.push([String(f.materia), f.nota === null || f.nota === undefined ? '' : f.nota]);
  });
  const k = String(anoCurso - 1);
  if (!mh[k] && d.enCuadernoAnterior === true && Array.isArray(d.notasAnteriorCuaderno) && d.notasAnteriorCuaderno.length) {
    mh[k] = { o: 'ev', m: d.notasAnteriorCuaderno.map((f) => [String(f.materia), f.nota === null || f.nota === undefined ? '' : f.nota]) };
  }
  return mh;
}
