// Frases de "Lo que muestran los datos": solo hechos, sin interpretación.
// Devuelve texto con **negritas**, que el panel convierte a HTML y el reporte a SVG.
import { fmt, signo } from "./graficos.js";

export function frasesResumen(R, segsAnt) {
  const nuc = R.pilares.filter((p) => !p.opcional && p.pct != null).sort((a, b) => b.pct - a.pct);
  const f = [];
  if (nuc.length) f.push(`El pilar más alto es **${nuc[0].corto}** (${fmt(nuc[0].pct)}%) y el más bajo, **${nuc[nuc.length - 1].corto}** (${fmt(nuc[nuc.length - 1].pct)}%)${nuc[nuc.length - 1].pct < 58 ? ", en zona de riesgo" : ""}.`);
  const segs = (segsAnt || []).filter((g) => g.visible);
  if (segs.length >= 2) {
    const pn = (g) => { const n = g.res.pilares.filter((p) => !p.opcional && p.pct != null); return n.reduce((a, b) => a + b.pct, 0) / n.length; };
    const d = pn(segs[segs.length - 1]) - pn(segs[0]);
    if (Math.abs(d) >= 3) f.push(`Quienes llevan **${segs[segs.length - 1].label.toLowerCase()}** puntúan ${fmt(Math.abs(d))} puntos ${d < 0 ? "menos" : "más"} que quienes llevan **${segs[0].label.toLowerCase()}**${segs[segs.length - 1].n < 10 ? ` (ojo: son ${segs[segs.length - 1].n} personas)` : ""}.`);
  }
  const op = R.patrones.filter((p) => p.operando);
  f.push(op.length
    ? `${op.length === 1 ? "Una cultura puede estar operando con su sombra" : `${op.length} culturas pueden estar operando con su sombra`}: ${op.map((p) => `**${p.nombre.replace(/^Cultura /, "").replace(/^del /, "")}** (${fmt(p.intensidad, 0)})`).join(" y ")}.`
    : "Ninguna de las culturas que nos habitan supera 50: no aparecen sombras operando con fuerza.");
  const vf = R.valores.faltantes[0], vv = R.valores.vividos[0];
  if (vf && vv) f.push(`El valor que más se vive es **${vv.label}** (${fmt(vv.pct, 0)}%) y el que más hace falta, **${vf.label}** (${fmt(vf.pct, 0)}%).`);
  const e = R.enps.trabajo;
  if (e.n) f.push(`eNPS como lugar de trabajo: **${signo(e.score)}** (${e.promotores} promotores y ${e.detractores} detractores).`);
  return f;
}
