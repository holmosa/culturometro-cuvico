// Gráficos SVG del Culturómetro (marca CUVICO). Cada función devuelve un SVG completo,
// listo para mostrarse en pantalla o descargarse como PNG en alta resolución.
import { ZONAS, UMBRAL_PATRON, MIN_SEGMENTO } from "./instrumento.js";

export const C = {
  azul: "#08509F", naranja: "#FE6106", negro: "#262626", gris: "#5B6672", linea: "#DCE2EA",
  azulClaro: "#E8F0F9", grisBg: "#F4F6F9", verde: "#1E9E5A", amarillo: "#E8A317", rojo: "#D64545",
};
const TINTE = { fortaleza: "#E3F4EA", media: "#FDF3DC", riesgo: "#FBE6E6" };
const FUERTE = { fortaleza: C.verde, media: C.amarillo, riesgo: C.rojo };
const F = "Rubik, Calibri, Arial, sans-serif";

export const fmt = (x, d = 1) => (x == null || isNaN(x) ? "—" : Number(x).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d }));
export const signo = (x) => (x == null ? "—" : (x > 0 ? "+" : "") + x);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const zonaKey = (pct) => (pct == null ? null : ZONAS.find((z) => pct >= z.desde).key);

export function envolver(texto, max) {
  const palabras = String(texto).split(/\s+/);
  const lineas = [];
  let l = "";
  for (const p of palabras) {
    if ((l + " " + p).trim().length > max && l) { lineas.push(l); l = p; } else l = (l + " " + p).trim();
  }
  if (l) lineas.push(l);
  return lineas;
}
export function txt(x, y, s, { size = 16, weight = 400, color = C.negro, anchor = "start", extra = "" } = {}) {
  return `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;
}
function svg(w, h, cuerpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${F}"><rect width="${w}" height="${h}" fill="#fff"/>${cuerpo}</svg>`;
}
function leyendaZonas(x, y) {
  let s = "", cx = x;
  [["fortaleza", "Fortaleza 85% a 100%"], ["media", "Zona media 58% a 84,9%"], ["riesgo", "Riesgo 0% a 57,9%"]].forEach(([k, l]) => {
    s += `<rect x="${cx}" y="${y - 11}" width="14" height="14" rx="3" fill="${FUERTE[k]}"/>` + txt(cx + 20, y + 1, l, { size: 14, color: C.gris });
    cx += 20 + l.length * 7.6 + 26;
  });
  return s;
}

// 1. Pilares: barras horizontales 0–100 con bandas de zona.
export function graficoPilares(pilares) {
  const filas = pilares.filter((p) => p.pct != null);
  const W = 1000, x0 = 200, x1 = 880, alto = 58, top = 30;
  const conNota = filas.some((p) => p.opcional);
  const H = top + filas.length * alto + (conNota ? 96 : 70);
  const X = (v) => x0 + ((x1 - x0) * v) / 100;
  let s = "";
  [["riesgo", 0, 58], ["media", 58, 85], ["fortaleza", 85, 100]].forEach(([k, a, b]) => {
    s += `<rect x="${X(a)}" y="${top - 10}" width="${X(b) - X(a)}" height="${filas.length * alto + 4}" fill="${TINTE[k]}"/>`;
  });
  [0, 25, 50, 58, 75, 85, 100].forEach((v) => {
    s += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 10}" y2="${top + filas.length * alto - 6}" stroke="#fff" stroke-width="${[58, 85].includes(v) ? 2 : 1}"/>`;
    s += txt(X(v), top + filas.length * alto + 14, `${v}%`, { size: 13, color: C.gris, anchor: "middle" });
  });
  filas.forEach((p, i) => {
    const y = top + i * alto;
    const z = zonaKey(p.pct);
    s += txt(x0 - 16, y + 26, p.corto + (p.opcional ? " *" : ""), { size: 19, weight: 600, color: C.azul, anchor: "end" });
    s += `<rect x="${x0}" y="${y + 8}" width="${X(p.pct) - x0}" height="28" rx="5" fill="${FUERTE[z]}"/>`;
    s += txt(X(p.pct) + 10, y + 29, `${fmt(p.pct)}%`, { size: 19, weight: 700, color: C.negro });
  });
  s += leyendaZonas(x0, top + filas.length * alto + 48);
  if (conNota) s += txt(x0, H - 12, "* Bloque complementario: no entra en el índice general", { size: 13, color: C.gris });
  return svg(W, H, s);
}

// 2. eNPS: puntaje y barra apilada de detractores, pasivos y promotores.
export function graficoENPS(e, titulo) {
  const W = 1000, H = 300;
  let s = "";
  if (!e || !e.n) return svg(W, 120, txt(W / 2, 60, "Sin respuestas", { anchor: "middle", color: C.gris }));
  const colorScore = e.score >= 30 ? C.verde : e.score >= 0 ? C.amarillo : C.rojo;
  s += `<rect x="20" y="20" width="250" height="200" rx="16" fill="${C.azulClaro}"/>`;
  s += txt(145, 80, "eNPS", { size: 18, weight: 600, color: C.azul, anchor: "middle" });
  s += txt(145, 160, signo(e.score), { size: 72, weight: 900, color: colorScore, anchor: "middle" });
  s += txt(145, 200, "de −100 a +100", { size: 14, color: C.gris, anchor: "middle" });
  envolver(titulo, 62).slice(0, 2).forEach((l, i) => (s += txt(310, 48 + i * 22, l, { size: 17, weight: 500, color: C.negro })));
  const x0 = 310, x1 = 975, y = 100, h = 56;
  const partes = [["Detractores", "0 a 6", e.detractores, C.rojo], ["Pasivos", "7 y 8", e.pasivos, C.amarillo], ["Promotores", "9 y 10", e.promotores, C.verde]];
  let cx = x0;
  partes.forEach(([lab, rango, n, col]) => {
    const w = ((x1 - x0) * n) / e.n;
    if (w > 0) {
      s += `<rect x="${cx}" y="${y}" width="${w}" height="${h}" fill="${col}"/>`;
      if (w > 70) s += txt(cx + w / 2, y + 36, `${fmt((n / e.n) * 100, 0)}%`, { size: 20, weight: 700, color: "#fff", anchor: "middle" });
    }
    cx += w;
  });
  s += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="none" rx="0" stroke="#fff" stroke-width="2"/>`;
  const colW = (x1 - x0) / 3;
  partes.forEach(([lab, rango, n, col], i) => {
    const cx2 = x0 + colW * i;
    s += `<rect x="${cx2}" y="${y + h + 24}" width="12" height="12" rx="3" fill="${col}"/>`;
    s += txt(cx2 + 20, y + h + 35, `${lab} (${rango})`, { size: 15, weight: 600, color: C.negro });
    s += txt(cx2 + 20, y + h + 62, `${n} personas`, { size: 22, weight: 700, color: col });
  });
  s += txt(310, H - 14, `${e.n} respuestas · promedio ${fmt(e.promedio)} sobre 10`, { size: 14, color: C.gris });
  return svg(W, H, s);
}

// 3. Distribución 0 a 10 (para la recomendación de productos, servicios y soluciones).
export function graficoDistribucion(e, titulo) {
  const W = 1000, H = 330, x0 = 60, x1 = 960, base = 250;
  if (!e || !e.n) return svg(W, 120, txt(W / 2, 60, "Sin respuestas", { anchor: "middle", color: C.gris }));
  const max = Math.max(...e.dist, 1);
  const bw = (x1 - x0) / 11;
  let s = "";
  envolver(titulo, 90).slice(0, 2).forEach((l, i) => (s += txt(x0, 28 + i * 22, l, { size: 17, weight: 500 })));
  e.dist.forEach((n, i) => {
    const h = (150 * n) / max;
    const col = i <= 6 ? C.rojo : i <= 8 ? C.amarillo : C.verde;
    s += `<rect x="${x0 + i * bw + 8}" y="${base - h}" width="${bw - 16}" height="${h}" rx="4" fill="${col}"/>`;
    if (n) s += txt(x0 + i * bw + bw / 2, base - h - 8, n, { size: 15, weight: 600, anchor: "middle" });
    s += txt(x0 + i * bw + bw / 2, base + 24, i, { size: 16, weight: 600, color: C.azul, anchor: "middle" });
  });
  s += `<line x1="${x0}" x2="${x1}" y1="${base}" y2="${base}" stroke="${C.linea}" stroke-width="2"/>`;
  s += txt(x0, H - 16, `9 o 10: ${e.promotores} (${fmt(e.pctPromotores)}%)   ·   7 u 8: ${e.pasivos} (${fmt(e.pctPasivos)}%)   ·   6 o menos: ${e.detractores} (${fmt(e.pctDetractores)}%)`, { size: 15, color: C.negro });
  s += txt(x1, H - 16, `Promedio ${fmt(e.promedio)} · eNPS ${signo(e.score)}`, { size: 15, weight: 700, color: C.azul, anchor: "end" });
  return svg(W, H, s);
}

// 4. Señales para anticiparse: mapa coloreado por distancia al promedio de la organización.
const POCAS = 10; // grupos visibles pero con pocas respuestas
function tinteDif(d) {
  if (d == null) return C.grisBg;
  if (d <= -10) return "#FFB27F"; if (d <= -6) return "#FFD2B3"; if (d <= -3) return "#FFE9DA";
  if (d >= 10) return "#A9C6E9"; if (d >= 6) return "#C9DCF2"; if (d >= 3) return "#E4EEF9";
  return "#F4F6F9";
}
const promNucleo = (pils) => { const n = pils.filter((p) => !p.opcional && p.pct != null); return n.length ? n.reduce((a, b) => a + b.pct, 0) / n.length : null; };
export function graficoSenales(segs, pilaresBase) {
  const pil = pilaresBase.filter((p) => p.pct != null);
  const W = 1000, colLab = 230, top = 92, filaH = 58;
  const cols = segs.length;
  const cw = Math.min(220, (W - colLab - 30) / Math.max(cols, 1));
  const H = top + (pil.length + 1) * filaH + 58;
  let s = "";
  segs.forEach((g, j) => {
    const x = colLab + j * cw + cw / 2;
    envolver(g.label, 18).slice(0, 2).forEach((l, i) => (s += txt(x, 28 + i * 20, l, { size: 16, weight: 700, color: C.azul, anchor: "middle" })));
    const chica = g.visible && g.n < POCAS;
    s += txt(x, 76, `${g.n} ${g.n === 1 ? "persona" : "personas"}${chica ? " · ⚠ pocas" : ""}`, { size: 13, color: chica ? C.naranja : C.gris, weight: chica ? 600 : 400, anchor: "middle" });
  });
  const base = { _prom: promNucleo(pil) };
  pil.forEach((p) => (base[p.key] = p.pct));
  const filas = [...pil.map((p) => ({ key: p.key, label: p.corto + (p.opcional ? " *" : "") })), { key: "_prom", label: "Promedio de los pilares", prom: true }];
  filas.forEach((f, i) => {
    const y = top + i * filaH;
    if (f.prom) s += `<line x1="20" x2="${colLab + cols * cw}" y1="${y - 2}" y2="${y - 2}" stroke="${C.azul}" stroke-width="1.5"/>`;
    s += txt(colLab - 16, y + 26, f.label, { size: f.prom ? 15 : 17, weight: f.prom ? 700 : 600, color: f.prom ? C.negro : C.azul, anchor: "end" });
    s += txt(colLab - 16, y + 44, `organización: ${fmt(base[f.key])}%`, { size: 12, color: C.gris, anchor: "end" });
    segs.forEach((g, j) => {
      const x = colLab + j * cw;
      let v = null;
      if (g.visible) v = f.prom ? promNucleo(g.res.pilares) : g.res.pilares.find((p) => p.key === f.key)?.pct ?? null;
      const d = v != null && base[f.key] != null ? v - base[f.key] : null;
      s += `<rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="${filaH - 8}" rx="8" fill="${tinteDif(d)}"/>`;
      if (v != null) {
        s += txt(x + cw / 2, y + 28, `${fmt(v)}%`, { size: 19, weight: 700, color: C.negro, anchor: "middle" });
        if (Math.abs(d) >= 0.05) s += txt(x + cw / 2, y + 45, `${d < 0 ? "▼" : "▲"} ${fmt(Math.abs(d))}`, { size: 12.5, weight: 600, color: d < 0 ? "#B34400" : C.azul, anchor: "middle" });
      } else s += txt(x + cw / 2, y + 34, g.visible ? "—" : `menos de ${MIN_SEGMENTO}`, { size: 13, color: C.gris, anchor: "middle" });
    });
  });
  // Leyenda
  const ly = H - 22;
  let lx = 20;
  s += txt(lx, ly + 5, "Distancia al promedio de la organización:", { size: 13.5, color: C.gris }); lx += 300;
  [["#FFB27F", "−10 o más"], ["#FFD2B3", "−6 a −10"], ["#FFE9DA", "−3 a −6"], ["#F4F6F9", "similar"], ["#E4EEF9", "+3 a +6"], ["#C9DCF2", "+6 a +10"], ["#A9C6E9", "+10 o más"]].forEach(([c, l]) => {
    s += `<rect x="${lx}" y="${ly - 8}" width="16" height="16" rx="3" fill="${c}" stroke="${C.linea}"/>` + txt(lx + 21, ly + 5, l, { size: 12.5, color: C.gris });
    lx += 21 + l.length * 6.6 + 16;
  });
  return svg(W, H, s);
}

// 4b. Señales en líneas: cómo evoluciona cada pilar a lo largo de los grupos (antigüedad o edad).
export function graficoSenalesLineas(segs, pilaresBase) {
  const vis = segs.filter((g) => g.visible);
  const W = 1000, H = 430, x0 = 90, x1 = 760, y0 = 40, y1 = 350;
  if (vis.length < 2) return svg(W, 140, txt(W / 2, 70, `Se necesitan al menos 2 grupos con ${MIN_SEGMENTO} respuestas o más`, { size: 16, color: C.gris, anchor: "middle" }));
  const pil = pilaresBase.filter((p) => p.pct != null);
  const series = pil.map((p) => ({ key: p.key, label: p.corto, opc: p.opcional, vals: vis.map((g) => g.res.pilares.find((q) => q.key === p.key)?.pct ?? null) }));
  const prom = { key: "_prom", label: "Promedio", vals: vis.map((g) => promNucleo(g.res.pilares)) };
  const todos = [...series.flatMap((x) => x.vals), ...prom.vals].filter((v) => v != null);
  const lo = Math.max(0, Math.floor((Math.min(...todos) - 4) / 5) * 5), hi = Math.min(100, Math.ceil((Math.max(...todos) + 3) / 5) * 5);
  const Y = (v) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
  const X = (i) => x0 + (i * (x1 - x0)) / (vis.length - 1);
  let s = "";
  for (let v = lo; v <= hi; v += 5) { s += `<line x1="${x0 - 10}" x2="${x1 + 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.linea}" stroke-width="1"/>` + txt(x0 - 18, Y(v) + 4, `${v}%`, { size: 12, color: C.gris, anchor: "end" }); }
  [58, 85].forEach((v) => { if (v > lo && v < hi) s += `<line x1="${x0 - 10}" x2="${x1 + 10}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 58 ? C.rojo : C.verde}" stroke-width="1.5" stroke-dasharray="6 5"/>` + txt(x1 + 8, Y(v) - 6, v === 58 ? "límite de riesgo (58%)" : "fortaleza (85%)", { size: 11.5, color: v === 58 ? C.rojo : C.verde, anchor: "end" }); });
  const caida = series.map((x) => ({ x, d: (x.vals[x.vals.length - 1] ?? 0) - (x.vals[0] ?? 0) })).sort((a, b) => a.d - b.d)[0];
  const etiquetas = [];
  series.forEach((x) => {
    const destacada = caida && x === caida.x && caida.d < -3;
    const col = destacada ? C.naranja : "#9AA7B6";
    s += `<polyline points="${x.vals.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}" fill="none" stroke="${col}" stroke-width="${destacada ? 3.5 : 2}" stroke-linejoin="round"/>`;
    x.vals.forEach((v, i) => (s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${destacada ? 5 : 3.5}" fill="${col}"/>`));
    etiquetas.push({ y: Y(x.vals[x.vals.length - 1]), t: `${x.label}${x.opc ? " *" : ""} ${fmt(x.vals[x.vals.length - 1])}%`, col, w: destacada ? 700 : 500 });
  });
  s += `<polyline points="${prom.vals.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}" fill="none" stroke="${C.azul}" stroke-width="5" stroke-linejoin="round"/>`;
  prom.vals.forEach((v, i) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="8" fill="${C.azul}" stroke="#fff" stroke-width="3"/>`; });
  etiquetas.push({ y: Y(prom.vals[prom.vals.length - 1]), t: `Promedio ${fmt(prom.vals[prom.vals.length - 1])}%`, col: C.azul, w: 800 });
  etiquetas.sort((a, b) => a.y - b.y);
  for (let i = 1; i < etiquetas.length; i++) if (etiquetas[i].y - etiquetas[i - 1].y < 19) etiquetas[i].y = etiquetas[i - 1].y + 19;
  etiquetas.forEach((e) => (s += txt(x1 + 24, e.y + 5, e.t, { size: 14.5, weight: e.w, color: e.col })));
  vis.forEach((g, i) => { s += txt(X(i), y1 + 32, g.label, { size: 15, weight: 700, color: C.azul, anchor: "middle" }); s += txt(X(i), y1 + 52, `${g.n} personas${g.n < POCAS ? " · ⚠ pocas" : ""}`, { size: 12.5, color: g.n < POCAS ? C.naranja : C.gris, anchor: "middle" }); });
  return svg(W, H, s);
}

// 5. Detalle de ítems de un pilar (escala sobre 10).
export function graficoItems(items, nombresPatron = {}, modo = "10") {
  const W = 1000, xT = 20, x0 = 590, x1 = 880, filaBase = 60;
  const filas = items.map((it) => {
    const lineas = envolver(it.texto, 62).slice(0, 3);
    return { it, lineas, h: Math.max(filaBase, 24 + lineas.length * 21 + (it.sombra ? 20 : 0)) };
  });
  const H = filas.reduce((a, f) => a + f.h, 0) + 46;
  const normales = items.filter((i) => !i.sombra);
  const max = Math.max(...normales.map((i) => i.sobre10 ?? 0));
  const min = Math.min(...normales.map((i) => i.sobre10 ?? 10));
  const X = (v) => x0 + ((x1 - x0) * v) / 10;
  let s = "", y = 10;
  filas.forEach(({ it, lineas, h }, i) => {
    if (i % 2 === 0) s += `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${C.grisBg}"/>`;
    lineas.forEach((l, k) => (s += txt(xT, y + 26 + k * 21, (k === lineas.length - 1 && it.texto.length > lineas.join(" ").length ? l + "…" : l), { size: 16 })));
    if (it.sombra) s += txt(xT, y + 26 + lineas.length * 21 + 1, `${nombresPatron[it.sombra] || ""} · % que reconoce la situación (5 a 7)`, { size: 12.5, weight: 600, color: C.naranja });
    const cy = y + h / 2;
    if (it.sombra && it.pctReconoce != null) {
      const w = ((x1 - x0) * it.pctReconoce) / 100;
      s += `<rect x="${x0}" y="${cy - 11}" width="${x1 - x0}" height="22" rx="11" fill="#FFF1E8"/>`;
      s += `<rect x="${x0}" y="${cy - 11}" width="${Math.max(4, w)}" height="22" rx="11" fill="${C.naranja}"/>`;
      s += txt(x1 + 16, cy + 1, `${fmt(it.pctReconoce, 0)}%`, { size: 21, weight: 700, color: C.naranja });
      s += txt(x1 + 16, cy + 18, "lo reconoce", { size: 11.5, color: C.naranja });
      y += h; return;
    }
    s += `<rect x="${x0}" y="${cy - 11}" width="${x1 - x0}" height="22" rx="5" fill="#fff" stroke="${C.linea}"/>`;
    if (it.sobre10 != null) {
      const z = zonaKey(it.pct);
      s += `<rect x="${x0}" y="${cy - 11}" width="${X(it.sobre10) - x0}" height="22" rx="5" fill="${FUERTE[z]}"/>`;
      const marca = it.sobre10 === max ? "▲" : it.sobre10 === min ? "▼" : "";
      s += txt(x1 + 16, cy + 7, modo === "pct" ? `${fmt(it.pct, 0)}%` : fmt(it.sobre10), { size: 21, weight: 700 });
      if (marca && max - min >= 0.3) s += txt(x1 + 66, cy + 6, marca, { size: 14, color: marca === "▲" ? C.verde : C.naranja });
    }
    y += h;
  });
  s += txt(xT, H - 12, (modo === "pct" ? "Promedio llevado a %, con el color de su zona" : "Promedio sobre 10, con el color de su zona") + " · En naranja: % que reconoce la situación", { size: 12.5, color: C.gris });
  s += txt(W - 20, H - 12, "▲ ítem más alto   ▼ ítem más bajo", { size: 13, color: C.gris, anchor: "end" });
  return svg(W, H, s);
}

// 6. Patrones de sombra: intensidad 0–100 con umbral.
export function graficoPatrones(patrones) {
  const W = 1000, x0 = 380, x1 = 900, filaH = 70, top = 40;
  const H = top + patrones.length * filaH + 50;
  const X = (v) => x0 + ((x1 - x0) * v) / 100;
  let s = "";
  s += `<rect x="${X(UMBRAL_PATRON)}" y="${top - 14}" width="${X(100) - X(UMBRAL_PATRON)}" height="${patrones.length * filaH + 6}" fill="${"#FFF4EC"}"/>`;
  s += txt(X(UMBRAL_PATRON) + 8, top - 20, "Puede estar operando", { size: 13, weight: 600, color: C.naranja });
  patrones.forEach((p, i) => {
    const y = top + i * filaH;
    s += txt(x0 - 18, y + 24, p.nombre, { size: 18, weight: 700, color: C.azul, anchor: "end" });
    envolver(`"${p.frase}"`, 40).slice(0, 2).forEach((l, k) => (s += txt(x0 - 18, y + 44 + k * 17, l, { size: 13, color: C.gris, anchor: "end", extra: 'font-style="italic"' })));
    s += `<rect x="${x0}" y="${y + 10}" width="${x1 - x0}" height="26" rx="6" fill="${C.grisBg}"/>`;
    if (p.intensidad != null) {
      s += `<rect x="${x0}" y="${y + 10}" width="${Math.max(2, X(p.intensidad) - x0)}" height="26" rx="6" fill="${p.operando ? C.naranja : C.azul}"/>`;
      s += txt(x1 + 14, y + 30, fmt(p.intensidad, 0), { size: 22, weight: 700, color: p.operando ? C.naranja : C.azul });
      if (p.pctReconoce != null) s += txt(x0, y + 56, `${fmt(p.pctReconoce, 0)}% lo reconoce (5 a 7)`, { size: 13, color: C.gris });
    }
  });
  s += `<line x1="${X(UMBRAL_PATRON)}" x2="${X(UMBRAL_PATRON)}" y1="${top - 14}" y2="${top + patrones.length * filaH - 8}" stroke="${C.naranja}" stroke-width="2" stroke-dasharray="6 5"/>`;
  [0, 25, 50, 75, 100].forEach((v) => (s += txt(X(v), H - 22, v, { size: 13, color: C.gris, anchor: "middle" })));
  s += txt(x0 - 18, H - 22, "Intensidad (0 a 100)", { size: 13, color: C.gris, anchor: "end" });
  return svg(W, H, s);
}

// 7. Valores: ranking con cantidad de menciones (formato compacto, para media columna).
export function graficoValores(lista, color, n, max = 10) {
  const top = lista.slice(0, max);
  const W = 640, x0 = 200, x1 = 500, filaH = 42;
  const H = Math.max(120, top.length * filaH + 46);
  const mx = Math.max(...top.map((v) => v.n), 1);
  let s = "";
  if (!top.length) return svg(W, 120, txt(W / 2, 60, "Sin respuestas", { anchor: "middle", color: C.gris }));
  top.forEach((v, i) => {
    const y = 10 + i * filaH;
    const w = Math.max(3, ((x1 - x0) * v.n) / mx);
    s += txt(x0 - 14, y + 24, v.label, { size: 17, weight: i < 3 ? 700 : 500, color: i < 3 ? C.azul : C.negro, anchor: "end" });
    s += `<rect x="${x0}" y="${y + 7}" width="${w}" height="24" rx="5" fill="${color}" opacity="${i < 3 ? 1 : 0.55}"/>`;
    s += txt(x0 + w + 10, y + 25, `${v.n}`, { size: 17, weight: 700 });
    s += txt(x0 + w + 16 + String(v.n).length * 10, y + 25, `(${fmt(v.pct, 0)}%)`, { size: 13, color: C.gris });
    if (v.enAmbas) s += `<circle cx="${W - 18}" cy="${y + 19}" r="7" fill="none" stroke="${C.naranja}" stroke-width="2.5"/>`;
  });
  s += txt(14, H - 12, `Menciones sobre ${n} personas`, { size: 13, color: C.gris });
  if (top.some((v) => v.enAmbas)) s += txt(W - 32, H - 12, "en el top 6 de las dos listas", { size: 13, color: C.naranja, anchor: "end" }) + `<circle cx="${W - 18}" cy="${H - 17}" r="6" fill="none" stroke="${C.naranja}" stroke-width="2.5"/>`;
  return svg(W, H, s);
}

// 8. Participación por área (barras simples).
export function graficoConteo(lista, color = C.azul, compacto = false) {
  const W = compacto ? 640 : 1000, x0 = compacto ? 190 : 260, x1 = compacto ? 560 : 880, filaH = 44;
  const H = Math.max(80, lista.length * filaH + 20);
  const mx = Math.max(...lista.map((v) => v.n), 1);
  let s = "";
  lista.forEach((v, i) => {
    const y = 10 + i * filaH;
    s += txt(x0 - 16, y + 24, v.label, { size: 17, weight: 600, color: C.azul, anchor: "end" });
    s += `<rect x="${x0}" y="${y + 6}" width="${x1 - x0}" height="24" rx="5" fill="${C.grisBg}"/>`;
    if (v.n) s += `<rect x="${x0}" y="${y + 6}" width="${((x1 - x0) * v.n) / mx}" height="24" rx="5" fill="${color}"/>`;
    s += txt(x1 + 14, y + 25, v.n, { size: 18, weight: 700 });
  });
  return svg(W, H, s);
}

// ---------- descarga PNG con Rubik incrustada ----------
let fuentesCSS = null;
async function cssFuentes() {
  if (fuentesCSS) return fuentesCSS;
  const pesos = [["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700], ["Black", 900]];
  const partes = await Promise.all(pesos.map(async ([n, w]) => {
    const buf = await (await fetch(`/fonts/Rubik-${n}.woff2`)).arrayBuffer();
    let bin = ""; const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return `@font-face{font-family:'Rubik';font-weight:${w};src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2');}`;
  }));
  fuentesCSS = partes.join("");
  return fuentesCSS;
}
export async function svgADataURL(svgTexto, escala = 2, tipo = "image/png", calidad = 0.92) {
  const css = await cssFuentes();
  const conFuente = svgTexto.replace(/^<svg([^>]*)>/, `<svg$1><style>${css}</style>`);
  const m = svgTexto.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const w = Number(m[1]), h = Number(m[2]);
  const url = URL.createObjectURL(new Blob([conFuente], { type: "image/svg+xml" }));
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
  await new Promise((r) => setTimeout(r, 60));
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * escala); cv.height = Math.round(h * escala);
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  return { dataURL: cv.toDataURL(tipo, calidad), w, h };
}
export async function descargarPNG(svgTexto, nombre, escala = 2) {
  const { dataURL } = await svgADataURL(svgTexto, escala);
  const a = document.createElement("a");
  a.href = dataURL; a.download = nombre.endsWith(".png") ? nombre : nombre + ".png";
  document.body.appendChild(a); a.click(); a.remove();
}

// ---------- Tablero principal (16:9, listo para una diapositiva) ----------
const polar = (cx, cy, r, gradosDesdeArriba) => {
  const a = ((gradosDesdeArriba - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
function arcoSemi(cx, cy, r, desde, hasta) {
  // 0 = extremo izquierdo, 100 = extremo derecho (semicírculo superior)
  const p = (v) => { const t = Math.PI * (1 - v / 100); return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; };
  const [x1, y1] = p(desde), [x2, y2] = p(hasta);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
function tarjeta(x, y, w, h, titulo, sub = "") {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#fff"/>`;
  s += `<rect x="${x + 26}" y="${y + 26}" width="5" height="22" rx="2.5" fill="${C.naranja}"/>`;
  s += txt(x + 40, y + 44, titulo, { size: 20, weight: 700, color: C.azul });
  if (sub) s += txt(x + w - 24, y + 44, sub, { size: 14, color: C.gris, anchor: "end" });
  return s;
}

export function graficoTablero(R, cfg, segsAnt, logos = {}) {
  const W = 1600, H = 900;
  const nombrePil = Object.fromEntries(R.pilares.map((p) => [p.key, p.corto]));
  let s = `<rect width="${W}" height="${H}" fill="${C.grisBg}"/>`;

  // Cabecera
  s += `<rect width="${W}" height="104" fill="${C.azul}"/>`;
  s += `<circle cx="${W - 300}" cy="-40" r="170" fill="#fff" opacity="0.05"/><circle cx="${W - 120}" cy="120" r="120" fill="${C.naranja}" opacity="0.10"/>`;
  let xTit = 40;
  if (logos.cliente) {
    s += `<rect x="32" y="20" width="150" height="64" rx="14" fill="#fff"/><image href="${logos.cliente}" x="44" y="28" width="126" height="48" preserveAspectRatio="xMidYMid meet"/>`;
    xTit = 206;
  }
  s += txt(xTit, 42, "CULTURÓMETRO", { size: 15, weight: 700, color: C.naranja, extra: 'letter-spacing="3"' });
  s += txt(xTit, 82, cfg.nombre + (cfg.periodo ? ` · ${cfg.periodo}` : ""), { size: 34, weight: 900, color: "#fff" });
  const part = R.total ? `${R.n} de ${R.total} personas · ${fmt(R.participacion, 0)}% de participación` : `${R.n} respuestas`;
  s += txt(W - 40, 46, part, { size: 18, weight: 600, color: "#fff", anchor: "end" });
  if (R.filtro) s += txt(W - 40, 74, `Filtro: ${R.filtro}`, { size: 15, color: "#FFD3B8", anchor: "end" });
  else if (logos.cuvico) s += `<image href="${logos.cuvico}" x="${W - 40 - 190}" y="60" width="190" height="16.4" preserveAspectRatio="xMaxYMid meet"/>`;

  // 1. Índice general (criterio CUVICO) con barra de zonas y respuestas favorables como apoyo
  s += tarjeta(24, 124, 500, 286, "Índice general de cultura");
  const zI = zonaKey(R.indice);
  s += txt(52, 250, `${fmt(R.indice)}%`, { size: 74, weight: 900, color: FUERTE[zI] || C.gris });
  const nomZ = ({ fortaleza: "FORTALEZA", media: "ZONA MEDIA", riesgo: "RIESGO" })[zI] || "";
  s += `<rect x="330" y="196" width="${nomZ.length * 11 + 28}" height="34" rx="17" fill="${TINTE[zI] || C.grisBg}"/>` + txt(344, 219, nomZ, { size: 15, weight: 800, color: FUERTE[zI] || C.gris, extra: 'letter-spacing="1.5"' });
  s += txt(330, 252, (R.pilares.some((p) => p.opcional) ? "5 pilares · Propósito va aparte *" : "promedio de los 5 pilares"), { size: 13.5, color: C.gris });
  const zb = 52, zw = 444, zy = 290, ZX = (v) => zb + (zw * v) / 100;
  [["riesgo", 0, 58], ["media", 58, 85], ["fortaleza", 85, 100]].forEach(([k, a2, b2]) => (s += `<rect x="${ZX(a2)}" y="${zy}" width="${ZX(b2) - ZX(a2)}" height="16" fill="${FUERTE[k]}" opacity="0.85"/>`));
  if (R.indice != null) { const mx = ZX(R.indice); s += `<path d="M${mx - 9} ${zy - 12} L${mx + 9} ${zy - 12} L${mx} ${zy - 1} Z" fill="${C.negro}"/><rect x="${mx - 2}" y="${zy - 2}" width="4" height="20" fill="${C.negro}"/>`; }
  [[0, "0%"], [58, "58%"], [85, "85%"], [100, "100%"]].forEach(([v, l]) => (s += txt(ZX(v), zy + 36, l, { size: 12.5, color: C.gris, anchor: v === 0 ? "start" : v === 100 ? "end" : "middle" })));
  s += txt(ZX(29), zy + 36, "riesgo", { size: 12, weight: 600, color: C.rojo, anchor: "middle" }) + txt(ZX(71.5), zy + 36, "zona media", { size: 12, weight: 600, color: "#B57F0B", anchor: "middle" });
  const fv = R.favorables;
  if (fv) s += txt(52, 362, `${fmt(fv.fav, 0)}% de las respuestas fueron favorables (5 a 7) · ${fmt(fv.des, 0)}% desfavorables (1 a 3)`, { size: 14, color: C.negro });
  s += txt(52, 390, "Índice: promedio de acuerdo de 1 a 7, llevado a porcentaje", { size: 12.5, color: C.gris });

  // 2. eNPS
  const e = R.enps.trabajo;
  s += tarjeta(24, 426, 500, 230, "Recomendación como lugar de trabajo");
  const colE = e.score == null ? C.gris : e.score >= 30 ? C.verde : e.score >= 0 ? C.amarillo : C.rojo;
  s += txt(64, 560, signo(e.score), { size: 82, weight: 900, color: colE });
  s += txt(66, 594, "eNPS · de −100 a +100", { size: 14, color: C.gris });
  if (e.n) {
    const bx = 258, bw = 236, by = 516;
    let cxx = bx;
    [[e.detractores, C.rojo], [e.pasivos, C.amarillo], [e.promotores, C.verde]].forEach(([n, col]) => { const w = (bw * n) / e.n; if (w > 0) s += `<rect x="${cxx}" y="${by}" width="${w}" height="20" fill="${col}"/>`; cxx += w; });
    [["Promotores", e.promotores, C.verde], ["Pasivos", e.pasivos, C.amarillo], ["Detractores", e.detractores, C.rojo]].forEach(([l, n, col], i) => {
      const y = by + 52 + i * 28;
      s += `<circle cx="${bx + 6}" cy="${y - 5}" r="6" fill="${col}"/>` + txt(bx + 20, y, l, { size: 15, color: C.negro }) + txt(bx + bw, y, `${n} · ${fmt((n / e.n) * 100, 0)}%`, { size: 15, weight: 700, color: C.negro, anchor: "end" });
    });
  }

  // 3. Radar de pilares
  const pil = R.pilares.filter((p) => p.pct != null);
  s += tarjeta(544, 124, 512, 532, "Los pilares");
  const rx = 800, ry = 392, RR = 150, base = 40;
  const rad = (v) => (RR * (Math.max(base, Math.min(100, v)) - base)) / (100 - base);
  const ang = (i) => (360 / pil.length) * i;
  const poly = (v) => pil.map((_, i) => polar(rx, ry, rad(v), ang(i)).map((n) => n.toFixed(1)).join(",")).join(" ");
  s += `<polygon points="${poly(100)}" fill="${TINTE.fortaleza}"/><polygon points="${poly(85)}" fill="${TINTE.media}"/><polygon points="${poly(58)}" fill="${TINTE.riesgo}"/>`;
  [58, 85, 100].forEach((v) => (s += `<polygon points="${poly(v)}" fill="none" stroke="#fff" stroke-width="2"/>`));
  pil.forEach((_, i) => { const [x, y] = polar(rx, ry, RR, ang(i)); s += `<line x1="${rx}" y1="${ry}" x2="${x}" y2="${y}" stroke="#fff" stroke-width="2"/>`; });
  const pts = pil.map((p, i) => polar(rx, ry, rad(p.pct), ang(i)));
  s += `<polygon points="${pts.map((q) => q.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="${C.azul}" fill-opacity="0.14" stroke="${C.azul}" stroke-width="3.5" stroke-linejoin="round"/>`;
  pil.forEach((p, i) => {
    const [x, y] = pts[i];
    s += `<circle cx="${x}" cy="${y}" r="7" fill="${FUERTE[zonaKey(p.pct)]}" stroke="#fff" stroke-width="2.5"/>`;
    const [lx, ly] = polar(rx, ry, RR + 44, ang(i));
    const anchor = Math.abs(lx - rx) < 30 ? "middle" : lx > rx ? "start" : "end";
    const dy = ly < ry - RR ? -6 : ly > ry + RR - 20 ? 14 : 0;
    s += txt(lx, ly + dy - 4, nombrePil[p.key] + (p.opcional ? " *" : ""), { size: 16, weight: 600, color: C.azul, anchor });
    s += txt(lx, ly + dy + 20, `${fmt(p.pct)}%`, { size: 20, weight: 800, color: C.negro, anchor });
  });
  let lx0 = 1056 - 24 - 226;
  [["riesgo", "Riesgo"], ["media", "Media"], ["fortaleza", "Fortaleza"]].forEach(([k, l]) => { s += `<rect x="${lx0}" y="634" width="12" height="12" rx="3" fill="${FUERTE[k]}"/>` + txt(lx0 + 17, 645, l, { size: 13, color: C.gris }); lx0 += 17 + l.length * 7 + 18; });
  s += txt(568, 632, "Escala desde 40%", { size: 12.5, color: C.gris });
  if (pil.some((p) => p.opcional)) s += txt(568, 648, "* Propósito no entra en el índice", { size: 12.5, color: C.gris });

  // 4. Señales por antigüedad (índice por grupo)
  s += tarjeta(1076, 124, 500, 286, "Índice según antigüedad");
  const vis = (segsAnt || []).filter((g) => g.visible);
  const promN = (g) => { const nn = g.res.pilares.filter((p) => !p.opcional && p.pct != null); return nn.reduce((a, b) => a + b.pct, 0) / nn.length; };
  if (vis.length >= 2) {
    const vals = vis.map(promN);
    const lo = Math.max(0, Math.floor((Math.min(...vals) - 8) / 5) * 5), hi = Math.min(100, Math.ceil((Math.max(...vals) + 6) / 5) * 5);
    const gx0 = 1140, gx1 = 1500, gy0 = 196, gy1 = 340;
    const Y = (v) => gy1 - ((v - lo) / (hi - lo)) * (gy1 - gy0);
    const X = (i) => gx0 + (i * (gx1 - gx0)) / (vis.length - 1);
    [58, 85].forEach((v) => { if (v > lo && v < hi) s += `<line x1="${gx0 - 30}" x2="${gx1 + 30}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 58 ? C.rojo : C.verde}" stroke-width="1.5" stroke-dasharray="5 5" opacity=".8"/>` + txt(gx1 + 52, Y(v) + 4, `${v}%`, { size: 12, color: v === 58 ? C.rojo : C.verde, anchor: "end" }); });
    s += `<polyline points="${vals.map((v, i) => `${X(i)},${Y(v)}`).join(" ")}" fill="none" stroke="${C.azul}" stroke-width="4" stroke-linejoin="round"/>`;
    vals.forEach((v, i) => {
      s += `<circle cx="${X(i)}" cy="${Y(v)}" r="9" fill="${FUERTE[zonaKey(v)]}" stroke="#fff" stroke-width="3"/>`;
      s += txt(X(i), Y(v) - 18, `${fmt(v)}%`, { size: 19, weight: 800, anchor: "middle" });
      const chica = vis[i].n < 10;
      s += txt(X(i), 372, vis[i].label, { size: 14, weight: 600, color: C.azul, anchor: "middle" });
      s += txt(X(i), 392, `${vis[i].n} personas${chica ? " ⚠" : ""}`, { size: 12, color: chica ? C.naranja : C.gris, anchor: "middle" });
    });
    const d = vals[vals.length - 1] - vals[0];
    if (Math.abs(d) >= 3) s += txt(1552, 170, `${d < 0 ? "▼" : "▲"} ${fmt(Math.abs(d))} puntos`, { size: 15, weight: 700, color: d < 0 ? C.naranja : C.azul, anchor: "end" });
  } else s += txt(1326, 290, "Se necesitan al menos 2 grupos de 5 personas", { size: 15, color: C.gris, anchor: "middle" });

  // 5. Patrones de sombra
  const operan = R.patrones.filter((p) => p.operando).length;
  s += tarjeta(1076, 426, 500, 230, "Las culturas que nos habitan");
  s += txt(1104, 494, `${operan} de 6 pueden estar operando con su sombra`, { size: 14, color: C.gris });
  R.patrones.slice(0, 3).forEach((p, i) => {
    const y = 512 + i * 43, bx = 1300, bw = 200;
    const nom = p.nombre.replace(/^Cultura del /, "");
    s += txt(1104, y + 17, nom.charAt(0) === '"' ? '"' + nom.charAt(1).toUpperCase() + nom.slice(2) : nom.charAt(0).toUpperCase() + nom.slice(1), { size: 17, weight: 700, color: p.operando ? C.naranja : C.azul });
    s += `<rect x="${bx}" y="${y + 3}" width="${bw}" height="18" rx="9" fill="${C.grisBg}"/>`;
    if (p.intensidad != null) s += `<rect x="${bx}" y="${y + 3}" width="${Math.max(6, (bw * p.intensidad) / 100)}" height="18" rx="9" fill="${p.operando ? C.naranja : C.azul}"/>`;
    s += `<line x1="${bx + bw / 2}" x2="${bx + bw / 2}" y1="${y - 2}" y2="${y + 26}" stroke="${C.negro}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    s += txt(bx + bw + 14, y + 19, fmt(p.intensidad, 0), { size: 19, weight: 800, color: p.operando ? C.naranja : C.azul });
  });
  s += txt(1552, 646, "Línea punteada = 50: desde ahí puede estar operando", { size: 12, color: C.gris, anchor: "end" });

  // 6. Valores
  const filaValores = (x, titulo, lista, col) => {
    let t = tarjeta(x, 676, 380, 200, titulo);
    lista.slice(0, 3).forEach((v, i) => {
      const y = 744 + i * 42;
      t += `<circle cx="${x + 44}" cy="${y + 12}" r="15" fill="${col}" opacity="${1 - i * 0.22}"/>` + txt(x + 44, y + 18, i + 1, { size: 15, weight: 800, color: "#fff", anchor: "middle" });
      t += txt(x + 72, y + 19, v.label, { size: 21, weight: 700, color: C.negro });
      t += txt(x + 352, y + 19, `${fmt(v.pct, 0)}%`, { size: 19, weight: 800, color: col, anchor: "end" });
    });
    return t;
  };
  s += filaValores(24, "Valores que se viven", R.valores.vividos, C.azul);
  s += filaValores(424, "Valores que hacen falta", R.valores.faltantes, C.naranja);

  // 7. Lo más fuerte y la mayor oportunidad
  s += `<rect x="824" y="676" width="752" height="200" rx="22" fill="#fff"/>`;
  const caja = (x, tit, it, col) => {
    let t = `<rect x="${x}" y="696" width="346" height="160" rx="16" fill="${col === C.verde ? "#EEF8F2" : "#FFF1E8"}"/>`;
    t += txt(x + 22, 728, tit, { size: 15, weight: 700, color: col, extra: 'letter-spacing="1.5"' });
    if (it && it.sombra) {
      const pr = col === C.verde ? 100 - it.pctReconoce : it.pctReconoce;
      t += txt(x + 324, 734, `${fmt(pr, 0)}%`, { size: 34, weight: 900, color: col, anchor: "end" });
      envolver(`«${it.texto}»`, 36).slice(0, 3).forEach((l, k) => (t += txt(x + 22, 766 + k * 21, l, { size: 15.5, color: C.negro, extra: 'font-style="italic"' })));
      t += txt(x + 22, 842, col === C.verde ? "de las personas no reconoce esta situación" : "de las personas reconoce esta situación", { size: 14, weight: 700, color: col });
    } else {
      t += txt(x + 324, 734, it ? fmt(it.sobre10) : "—", { size: 34, weight: 900, color: col, anchor: "end" });
      if (it) envolver(it.texto, 36).slice(0, 3).forEach((l, k, arr) => (t += txt(x + 22, 766 + k * 21, l, { size: 15.5, color: C.negro })));
      if (it) t += txt(x + 22, 842, "promedio sobre 10", { size: 14, weight: 700, color: col });
    }
    return t;
  };
  const conEmp = (it) => it && { ...it, texto: String(it.texto).split("{E}").join(cfg.nombre) };
  s += caja(844, "LO MÁS FUERTE", conEmp(R.itemMasAlto), C.verde);
  s += caja(1210, "LA MAYOR OPORTUNIDAD", conEmp(R.itemMasBajo), C.naranja);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${F}">${s}</svg>`;
}

export async function aDataURL(url) {
  const blob = await (await fetch(url)).blob();
  return new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
}

// ---------- Recomendación (eNPS) completa, 16:9 ----------
function persona(x, y, col, h = 92) {
  const k = h / 92;
  return `<g transform="translate(${x},${y}) scale(${k})" fill="${col}"><circle cx="0" cy="10" r="10"/><path d="M-13 24h26a5 5 0 0 1 5 5v28a4 4 0 0 1-8 0V35h-2v53a5 5 0 0 1-10 0V62h-2v26a5 5 0 0 1-10 0V35h-2v22a4 4 0 0 1-8 0V29a5 5 0 0 1 5-5z"/></g>`;
}
function gaugeENPS(cx, cy, r, score) {
  const p = (v) => { const t = Math.PI * (1 - (v + 100) / 200); return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; };
  const arco = (a, b) => { const [x1, y1] = p(a), [x2, y2] = p(b); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  let s = `<rect x="${cx - r - 26}" y="${cy - r - 26}" width="${2 * r + 52}" height="${r + 80}" rx="22" fill="#F4F6F9"/>`;
  s += `<path d="${arco(-100, 0)}" stroke="${C.rojo}" stroke-width="22" fill="none"/><path d="${arco(0, 30)}" stroke="${C.amarillo}" stroke-width="22" fill="none"/><path d="${arco(30, 100)}" stroke="${C.verde}" stroke-width="22" fill="none"/>`;
  [-100, -50, 0, 50, 100].forEach((v) => { const [x, y] = (() => { const t = Math.PI * (1 - (v + 100) / 200); return [cx + (r - 30) * Math.cos(t), cy - (r - 30) * Math.sin(t)]; })(); s += txt(x, y + 4, v > 0 ? "+" + v : v, { size: 11, color: C.gris, anchor: "middle" }); });
  if (score != null) {
    const t = Math.PI * (1 - (Math.max(-100, Math.min(100, score)) + 100) / 200);
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + (r - 6) * Math.cos(t)}" y2="${cy - (r - 6) * Math.sin(t)}" stroke="${C.negro}" stroke-width="5" stroke-linecap="round"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="10" fill="${C.negro}"/>`;
  return s;
}

export function graficoENPSCompleto(R, cfg) {
  const W = 1600, H = 900;
  let s = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += txt(40, 78, "Recomendación (eNPS)", { size: 50, weight: 900, color: C.azul });
  s += txt(42, 120, "Qué tan probable es que recomienden la organización, de 0 a 10", { size: 21, color: C.negro });
  if (R.filtro) s += txt(42, 150, `Filtro: ${R.filtro}`, { size: 16, color: C.naranja, weight: 600 });

  // Escala de personas 0 a 10
  const px0 = 1046, pw = 47, py = 44;
  const grupos = [[0, 6, C.rojo, "#FBE6E6", "DETRACTORES"], [7, 8, C.amarillo, "#FDF3DC", "PASIVOS"], [9, 10, C.verde, "#E3F4EA", "PROMOTORES"]];
  grupos.forEach(([a, b, col, bg, lab], gi) => {
    const x = px0 + a * pw + gi * 8, w = (b - a + 1) * pw;
    s += `<rect x="${x}" y="${py}" width="${w}" height="104" rx="10" fill="${bg}" stroke="${col}" stroke-width="2"/>`;
    s += txt(x + w / 2, py - 12, lab, { size: 14, weight: 700, color: col, anchor: "middle" });
    for (let n = a; n <= b; n++) {
      const cx = x + (n - a) * pw + pw / 2;
      s += persona(cx, py + 10, col, 84);
      s += txt(cx, py + 130, n, { size: 16, weight: 700, color: col, anchor: "middle" });
    }
  });

  // Definiciones
  const defs = [
    ["Detractores", "0 a 6", C.rojo, "Integrantes con experiencias negativas. Pueden dañar la marca e impedir el crecimiento."],
    ["Pasivos", "7 y 8", C.amarillo, "Integrantes satisfechos, pero sin entusiasmo. No recomiendan de forma activa y son vulnerables a otras ofertas."],
    ["Promotores", "9 y 10", C.verde, "Integrantes entusiastas y fieles. Impulsan el crecimiento al quedarse y recomendar a otros."],
  ];
  defs.forEach(([t, r, col, d], i) => {
    const x = 40 + i * 515, y = 198;
    s += `<rect x="${x}" y="${y}" width="495" height="170" rx="18" fill="#fff" stroke="${C.linea}" stroke-width="1.5"/><rect x="${x}" y="${y}" width="495" height="8" rx="4" fill="${col}"/>`;
    s += `<circle cx="${x + 36}" cy="${y + 52}" r="15" fill="${col}"/>` + txt(x + 36, y + 59, i === 0 ? "−" : i === 1 ? "=" : "+", { size: 22, weight: 800, color: "#fff", anchor: "middle" });
    s += txt(x + 64, y + 60, t, { size: 26, weight: 800, color: C.negro }) + txt(x + 470, y + 62, r, { size: 30, weight: 900, color: col, anchor: "end" });
    envolver(d, 50).slice(0, 3).forEach((l, k) => (s += txt(x + 28, y + 102 + k * 24, l, { size: 17, color: C.negro })));
  });

  // Tarjetas de las dos preguntas
  const tarjetaE = (x, e, titulo, etiqueta, colBorde) => {
    const y = 392, w = 750, h = 380;
    let t = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="#fff" stroke="${C.linea}" stroke-width="1.5"/><rect x="${x}" y="${y}" width="8" height="${h}" rx="4" fill="${colBorde}"/>`;
    envolver(titulo, 46).slice(0, 2).forEach((l, k) => (t += txt(x + 36, y + 50 + k * 32, l, { size: 24, weight: 800, color: C.azul })));
    if (!e || !e.n) return t + txt(x + w / 2, y + 200, "Sin respuestas", { size: 18, color: C.gris, anchor: "middle" });
    const col = e.score >= 30 ? C.verde : e.score >= 0 ? C.amarillo : C.rojo;
    t += txt(x + 250, y + 210, signo(e.score), { size: 104, weight: 900, color: col, anchor: "middle" });
    t += txt(x + 250, y + 248, etiqueta, { size: 21, color: C.negro, anchor: "middle" });
    t += gaugeENPS(x + 580, y + 206, 84, e.score);
    t += txt(x + 580, y + 244, signo(e.score), { size: 20, weight: 700, color: C.negro, anchor: "middle" });
    [["Promotores", e.promotores, C.verde, "#EEF8F2"], ["Pasivos", e.pasivos, "#B57F0B", "#FDF6E4"], ["Detractores", e.detractores, C.rojo, "#FCEFEF"]].forEach(([l, n, c2, bg], k) => {
      const bx = x + 32 + k * 232, by = y + 280;
      t += `<rect x="${bx}" y="${by}" width="218" height="80" rx="14" fill="${bg}"/>`;
      t += txt(bx + 109, by + 40, n, { size: 34, weight: 900, color: c2, anchor: "middle" });
      t += txt(bx + 109, by + 66, `${l} · ${fmt((n / e.n) * 100, 0)}%`, { size: 16, color: C.negro, anchor: "middle" });
    });
    return t;
  };
  const E = cfg.nombre;
  s += tarjetaE(40, R.enps.soluciones, `"Recomendaría los productos, servicios y soluciones de ${E}"`, "eNPS productos, servicios y soluciones", C.azul);
  s += tarjetaE(810, R.enps.trabajo, `"Recomendaría ${E} como lugar de trabajo"`, "eNPS lugar de trabajo", C.naranja);

  // Lectura factual
  const a = R.enps.trabajo.score, b = R.enps.soluciones.score;
  let lect = "";
  if (a != null && b != null) {
    const d = b - a;
    lect = d === 0 ? `Las dos recomendaciones tienen el mismo puntaje (${signo(a)}).`
      : `La recomendación ${d > 0 ? "de los productos, servicios y soluciones" : "como lugar de trabajo"} supera a la otra por ${Math.abs(d)} puntos (${signo(Math.max(a, b))} frente a ${signo(Math.min(a, b))}). Hay ${R.enps.trabajo.detractores} detractores como lugar de trabajo.`;
  }
  s += `<rect x="40" y="796" width="1520" height="72" rx="14" fill="#FFF1E8"/><rect x="40" y="796" width="8" height="72" rx="4" fill="${C.naranja}"/>`;
  s += txt(70, 840, "Lectura:", { size: 21, weight: 800, color: C.negro }) + txt(174, 840, lect, { size: 20, color: C.negro });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${F}">${s}</svg>`;
}

// Respuestas favorables por pilar (barras apiladas)
export function graficoFavorablesPilares(pilares) {
  const filas = pilares.filter((p) => p.pctFav != null);
  const W = 1000, x0 = 200, x1 = 940, filaH = 56, top = 20;
  const H = top + filas.length * filaH + 56;
  let s = "";
  filas.forEach((p, i) => {
    const y = top + i * filaH;
    s += txt(x0 - 16, y + 27, p.corto + (p.opcional ? " *" : ""), { size: 19, weight: 600, color: C.azul, anchor: "end" });
    let cx = x0;
    [[p.pctFav, C.verde], [p.pctNeu, "#B9C3CF"], [p.pctDes, C.rojo]].forEach(([v, col]) => {
      const w = ((x1 - x0) * v) / 100;
      if (w > 0) s += `<rect x="${cx}" y="${y + 6}" width="${w}" height="32" fill="${col}"/>`;
      if (w > 48) s += txt(cx + w / 2, y + 28, `${fmt(v, 0)}%`, { size: 16, weight: 700, color: "#fff", anchor: "middle" });
      cx += w;
    });
  });
  let lx = x0;
  [["Favorables (5 a 7)", C.verde], ["Neutras (4)", "#B9C3CF"], ["Desfavorables (1 a 3)", C.rojo]].forEach(([l, col]) => {
    s += `<rect x="${lx}" y="${H - 30}" width="14" height="14" rx="3" fill="${col}"/>` + txt(lx + 20, H - 18, l, { size: 14, color: C.gris });
    lx += 20 + l.length * 7.5 + 28;
  });
  return svg(W, H, s);
}

// ---------- Referencia CUVICO: la organización frente al promedio de otras ----------
export function graficoReferencia(pilaresOrg, ref) {
  const filas = pilaresOrg.filter((p) => p.pct != null && ref.pilares[p.key] != null);
  const idxOrg = promNucleo(pilaresOrg);
  const todas = [...filas.map((p) => ({ label: p.corto + (p.opcional ? " *" : ""), a: p.pct, b: ref.pilares[p.key], nb: ref.nPilar?.[p.key] })), { label: "Índice general", a: idxOrg, b: ref.indice, total: true }];
  const W = 1000, x0 = 220, x1 = 820, filaH = 74, top = 50;
  const H = top + todas.length * filaH + 50;
  const X = (v) => x0 + ((x1 - x0) * v) / 100;
  let s = "";
  s += `<rect x="${x0}" y="14" width="14" height="14" rx="3" fill="${C.azul}"/>` + txt(x0 + 20, 26, "Esta organización", { size: 14, color: C.negro });
  s += `<rect x="${x0 + 170}" y="14" width="14" height="14" rx="3" fill="#B9C3CF"/>` + txt(x0 + 190, 26, `Referencia CUVICO (${ref.n} organizaciones)`, { size: 14, color: C.negro });
  todas.forEach((f, i) => {
    const y = top + i * filaH;
    if (f.total) s += `<line x1="20" x2="${W - 20}" y1="${y - 4}" y2="${y - 4}" stroke="${C.azul}" stroke-width="1.5"/>`;
    s += txt(x0 - 16, y + 36, f.label, { size: 18, weight: f.total ? 800 : 600, color: f.total ? C.negro : C.azul, anchor: "end" });
    s += `<rect x="${x0}" y="${y + 8}" width="${X(f.a) - x0}" height="24" rx="5" fill="${C.azul}"/>` + txt(X(f.a) + 8, y + 26, `${fmt(f.a)}%`, { size: 15, weight: 700 });
    s += `<rect x="${x0}" y="${y + 36}" width="${X(f.b) - x0}" height="18" rx="5" fill="#B9C3CF"/>` + txt(X(f.b) + 8, y + 50, `${fmt(f.b)}%`, { size: 13, color: C.gris });
    const d = f.a - f.b;
    s += txt(W - 24, y + 36, `${d >= 0 ? "▲ +" : "▼ "}${fmt(d)}`, { size: 19, weight: 800, color: Math.abs(d) < 1.5 ? C.gris : d > 0 ? C.verde : C.naranja, anchor: "end" });
  });
  s += txt(20, H - 14, "Diferencia en puntos frente a la referencia · * Propósito se compara solo con organizaciones que lo midieron", { size: 12.5, color: C.gris });
  return svg(W, H, s);
}
