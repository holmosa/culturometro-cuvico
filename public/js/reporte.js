// Reporte PDF del Culturómetro: páginas 16:9 armadas en SVG con la marca CUVICO.
import * as G from "./graficos.js";
import { calcular, segmentar } from "./calculos.js";
import { frasesResumen } from "./resumen.js";
import { PATRONES, ENPS, PREGUNTA_CAMBIO, MIN_SEGMENTO, UMBRAL_PATRON, VERSION, textoConEmpresa, zonaDe } from "./instrumento.js";
import { nombreArchivo } from "./exportar.js";

const { C, txt, envolver, fmt } = G;
const W = 1600, H = 900;
const F = "Rubik, Calibri, Arial, sans-serif";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function cargarScript(src) {
  return new Promise((ok, mal) => {
    if (window.jspdf) return ok();
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; document.head.appendChild(s);
  });
}

// Inserta un SVG completo dentro de otro, en la caja indicada (mantiene proporción).
function incrustar(svg, x, y, w, hMax) {
  const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const vw = Number(m[1]), vh = Number(m[2]);
  let ww = w, hh = (w * vh) / vw;
  if (hMax && hh > hMax) { hh = hMax; ww = (hMax * vw) / vh; }
  const xx = x + (w - ww) / 2;
  return { svg: svg.replace(/^<svg([^>]*?)\swidth="[\d.]+"\sheight="[\d.]+"/, `<svg$1 x="${xx}" y="${y}" width="${ww}" height="${hh}"`), h: hh };
}
// Texto con **negritas** en varias líneas
function parrafo(x, y, texto, { max = 80, size = 24, alto = 36, color = C.negro } = {}) {
  const lineas = envolver(texto, max);
  let s = "";
  let negrita = false;
  lineas.forEach((l, i) => {
    const partes = l.split("**");
    let spans = "";
    partes.forEach((p, k) => {
      if (k > 0) negrita = !negrita;
      if (p) spans += `<tspan font-weight="${negrita ? 800 : 400}" fill="${negrita ? C.azul : color}">${esc(p)}</tspan>`;
    });
    s += `<text x="${x}" y="${y + i * alto}" font-family="${F}" font-size="${size}">${spans}</text>`;
  });
  return { svg: s, h: lineas.length * alto };
}

function pagina(ctx, titulo, subtitulo, cuerpo) {
  ctx.nro++;
  let s = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  s += `<rect x="0" y="0" width="${W}" height="10" fill="${C.azul}"/><rect x="0" y="0" width="160" height="10" fill="${C.naranja}"/>`;
  s += txt(60, 62, `CULTURÓMETRO · ${ctx.cfg.nombre.toUpperCase()}`, { size: 15, weight: 700, color: C.naranja, extra: 'letter-spacing="2"' });
  s += txt(60, 112, titulo, { size: 42, weight: 900, color: C.azul });
  if (subtitulo) s += txt(62, 148, subtitulo, { size: 19, color: C.gris });
  s += cuerpo;
  s += `<line x1="60" x2="${W - 60}" y1="${H - 52}" y2="${H - 52}" stroke="${C.linea}"/>`;
  s += txt(60, H - 22, `${ctx.cfg.nombre}${ctx.cfg.periodo ? " · " + ctx.cfg.periodo : ""}${ctx.filtro ? " · Filtro: " + ctx.filtro : ""}`, { size: 14, color: C.gris });
  if (ctx.logoColor) s += `<image href="${ctx.logoColor}" x="${W / 2 - 75}" y="${H - 38}" width="150" height="13" preserveAspectRatio="xMidYMid meet"/>`;
  s += txt(W - 60, H - 22, String(ctx.nro), { size: 15, weight: 700, color: C.azul, anchor: "end" });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${F}">${s}</svg>`;
}

function portada(ctx, R) {
  let s = `<rect width="${W}" height="${H}" fill="${C.azul}"/>`;
  s += `<circle cx="${W - 140}" cy="120" r="300" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="3"/><circle cx="${W - 60}" cy="60" r="180" fill="none" stroke="${C.naranja}" stroke-opacity=".45" stroke-width="3"/><circle cx="-40" cy="${H + 40}" r="260" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="3"/>`;
  if (ctx.cfg.logo) s += `<rect x="100" y="110" width="260" height="110" rx="20" fill="#fff"/><image href="${ctx.cfg.logo}" x="120" y="125" width="220" height="80" preserveAspectRatio="xMidYMid meet"/>`;
  s += txt(100, 330, "CULTURÓMETRO", { size: 24, weight: 700, color: C.naranja, extra: 'letter-spacing="5"' });
  s += txt(100, 420, "Resultados de la encuesta de cultura", { size: 58, weight: 900, color: "#fff" });
  s += txt(100, 492, ctx.cfg.nombre, { size: 44, weight: 700, color: "#fff" });
  s += `<rect x="100" y="526" width="90" height="7" rx="3.5" fill="${C.naranja}"/>`;
  const linea = R.total ? `${R.n} de ${R.total} personas respondieron (${fmt(R.participacion, 0)}% de participación)` : `${R.n} personas respondieron`;
  s += txt(100, 590, linea, { size: 24, color: "#fff" });
  s += txt(100, 628, `${ctx.cfg.periodo ? ctx.cfg.periodo + " · " : ""}Generado el ${new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}`, { size: 20, color: "#CFE0F3" });
  if (ctx.filtro) s += txt(100, 666, `Filtro aplicado: ${ctx.filtro}`, { size: 20, weight: 700, color: "#FFD3B8" });
  if (ctx.logoNeg) s += `<image href="${ctx.logoNeg}" x="100" y="${H - 110}" width="260" height="22.4" preserveAspectRatio="xMinYMid meet"/>`;
  s += txt(W - 100, H - 92, "www.cuvico.com.co", { size: 18, color: "#CFE0F3", anchor: "end" });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${F}">${s}</svg>`;
}

export async function generarReporte(cfg, resps, { filtro = "", referencia = null, alAvanzar = () => {} } = {}) {
  await cargarScript("/vendor/jspdf.umd.min.js");
  const R = calcular(resps, cfg);
  R.filtro = filtro;
  const segsAnt = segmentar(resps, cfg, "antiguedad");
  const ctx = { cfg, filtro, nro: 0,
    logoColor: await G.aDataURL("/img/cuvico-horizontal-color.png"),
    logoNeg: await G.aDataURL("/img/cuvico-horizontal-negativo-simbolo-naranja.png") };
  const paginas = [];

  // 1. Portada y 2. Tablero
  paginas.push(portada(ctx, R)); ctx.nro++;
  paginas.push(G.graficoTablero(R, cfg, segsAnt, { cliente: cfg.logo, cuvico: ctx.logoNeg })); ctx.nro++;

  // 3. Lo que muestran los datos
  {
    let c = "", y = 230;
    frasesResumen(R, segsAnt).forEach((f) => {
      c += `<circle cx="78" cy="${y - 9}" r="8" fill="${C.naranja}"/>`;
      const p = parrafo(104, y, f, { max: 92, size: 27, alto: 40 });
      c += p.svg; y += p.h + 26;
    });
    c += `<rect x="60" y="${H - 150}" width="${W - 120}" height="70" rx="14" fill="${C.azulClaro}"/>`;
    c += txt(90, H - 106, "Estos datos son el punto de partida. La lectura completa surge de integrarlos con los cafés y los talleres con los líderes.", { size: 19, color: C.azul, weight: 600 });
    paginas.push(pagina(ctx, "Lo que muestran los datos", "Hechos principales de la encuesta", c));
  }

  // 4. eNPS
  paginas.push(G.graficoENPSCompleto(R, cfg)); ctx.nro++;

  // 5. Pilares
  {
    const a = incrustar(G.graficoPilares(R.pilares), 40, 215, 780, 540);
    const b = incrustar(G.graficoFavorablesPilares(R.pilares), 820, 215, 740, 540);
    let c = txt(80, 200, "Índice por pilar (promedio de 1 a 7 llevado a %)", { size: 20, weight: 700, color: C.azul }) + a.svg;
    c += txt(860, 200, "Cómo se repartieron las respuestas", { size: 20, weight: 700, color: C.azul }) + b.svg;
    const zI = zonaDe(R.indice);
    c += parrafo(80, 790, `Índice general: **${fmt(R.indice)}%** (${(zI?.nombre || "").toLowerCase()}). Zonas: fortaleza desde 85%, zona media de 58% a 84,9% y riesgo por debajo de 58%.${R.pilares.some((p) => p.opcional) ? " Propósito (*) no entra en el índice." : ""}`, { max: 140, size: 18, alto: 26 }).svg;
    paginas.push(pagina(ctx, "Los pilares", "Resultado de cada pilar de la cultura", c));
  }

  // 5b. Referencia CUVICO (si hay suficientes organizaciones)
  if (referencia && referencia.n >= 5) {
    const a = incrustar(G.graficoReferencia(R.pilares, referencia), 120, 190, 1360, 600);
    const c = a.svg + parrafo(80, 820, `Promedio de **${referencia.n} organizaciones** acompañadas por CUVICO con la misma versión del instrumento. Cada organización pesa lo mismo.`, { max: 140, size: 18, alto: 26 }).svg;
    paginas.push(pagina(ctx, "Frente a la Referencia CUVICO", "Cada pilar comparado con el promedio de otras organizaciones", c));
  }

  // 6. Señales
  {
    const segs = segmentar(resps, cfg, "antiguedad");
    const a = incrustar(G.graficoSenalesLineas(segs, R.pilares), 40, 220, 760, 560);
    const b = incrustar(G.graficoSenales(segs, R.pilares), 820, 220, 740, 560);
    let c = txt(80, 200, "Cómo cambia cada pilar según la antigüedad", { size: 20, weight: 700, color: C.azul }) + a.svg;
    c += txt(860, 200, "Cada grupo frente al promedio de la organización", { size: 20, weight: 700, color: C.azul }) + b.svg;
    c += txt(80, 806, `Naranja: por debajo del promedio de la organización · Azul: por encima · Los grupos con menos de ${MIN_SEGMENTO} respuestas no se muestran.`, { size: 16, color: C.gris });
    paginas.push(pagina(ctx, "Señales para anticiparse", "Si un grupo vive la cultura muy distinto al resto, ahí conviene mirar primero", c));
  }

  // 7. Ítems: dos pilares por página
  {
    const np = Object.fromEntries(PATRONES.map((p) => [p.key, p.nombre]));
    const pil = R.pilares.filter((p) => p.pct != null);
    for (let i = 0; i < pil.length; i += 2) {
      let c = "";
      pil.slice(i, i + 2).forEach((p, k) => {
        const x = 60 + k * 760;
        const its = R.items.filter((it) => it.pilar === p.key).map((it) => ({ ...it, texto: textoConEmpresa(it.texto, cfg.nombre) }));
        c += txt(x + 10, 205, `${p.nombre}: ${fmt(p.sobre10)}/10`, { size: 23, weight: 800, color: C.azul });
        c += txt(x + 10, 233, `${fmt(p.pct)}% · ${zonaDe(p.pct)?.nombre || ""}${p.opcional ? " · no entra en el índice" : ""}`, { size: 16, color: C.gris });
        c += incrustar(G.graficoItems(its, np), x, 250, 720, 560).svg;
      });
      paginas.push(pagina(ctx, "Detalle por pilar", "Promedio de cada afirmación sobre 10 · en naranja, % que reconoce la situación", c));
    }
  }

  // 8. Las culturas que nos habitan
  {
    const a = incrustar(G.graficoPatrones(R.patrones), 40, 180, 900, 620);
    let c = a.svg, y = 210;
    const op = R.patrones.filter((p) => p.operando);
    c += txt(990, y, op.length ? "Culturas que pueden estar operando" : "Ninguna supera 50", { size: 21, weight: 800, color: C.naranja }); y += 40;
    (op.length ? op : R.patrones.slice(0, 2)).slice(0, 3).forEach((p) => {
      c += txt(990, y, p.nombre, { size: 20, weight: 800, color: C.azul }); y += 28;
      const s1 = parrafo(990, y, `**Sombra:** ${p.sombra}`, { max: 52, size: 16, alto: 23 }); c += s1.svg; y += s1.h + 4;
      const s2 = parrafo(990, y, `**Luz:** ${p.luz}`, { max: 52, size: 16, alto: 23 }); c += s2.svg; y += s2.h + 22;
    });
    c += txt(80, 820, `Intensidad de 0 a 100: desde ${UMBRAL_PATRON}, la sombra puede estar operando. Cada cultura se mide con una afirmación: es una señal para conversar, no un diagnóstico.`, { size: 16, color: C.gris });
    paginas.push(pagina(ctx, "Las culturas que nos habitan", "Toda cultura tiene luz y sombra", c));
  }

  // 9. Valores
  {
    const a = incrustar(G.graficoValores(R.valores.vividos, C.azul, R.n), 60, 230, 720, 560);
    const b = incrustar(G.graficoValores(R.valores.faltantes, C.naranja, R.n), 820, 230, 720, 560);
    let c = txt(80, 210, "Valores que se viven", { size: 24, weight: 800, color: C.azul }) + a.svg;
    c += txt(840, 210, "Valores que hacen falta", { size: 24, weight: 800, color: C.naranja }) + b.svg;
    paginas.push(pagina(ctx, "Cultura actual y deseada", "Cada persona eligió 3 valores de cada lista; el % indica cuántas personas eligieron cada uno", c));
  }

  // 10. Una cosa a cambiar
  if (R.cambios.length) {
    let c = "";
    const lista = R.cambios.slice(0, 14);
    lista.forEach((v, i) => {
      const col = i % 2, fila = Math.floor(i / 2);
      const x = 60 + col * 750, y = 180 + fila * 88;
      c += `<rect x="${x}" y="${y}" width="730" height="76" rx="12" fill="${C.grisBg}"/><rect x="${x}" y="${y}" width="5" height="76" rx="2" fill="${C.naranja}"/>`;
      envolver(`«${v.texto}»`, 78).slice(0, 2).forEach((l, k, arr) => (c += txt(x + 22, y + 32 + k * 25, k === 1 && v.texto.length > arr.join(" ").length ? l + "…" : l, { size: 17, color: C.negro, extra: 'font-style="italic"' })));
    });
    if (R.cambios.length > lista.length) c += txt(80, 820, `Se muestran ${lista.length} de ${R.cambios.length} respuestas. El listado completo está en el Excel.`, { size: 16, color: C.gris });
    paginas.push(pagina(ctx, "Si pudieras cambiar una cosa…", PREGUNTA_CAMBIO.replace("Si pudieras", "Respuestas a: si pudieras"), c));
  }

  // 11. Metodología
  {
    const puntos = [
      `**Escala:** cada afirmación se responde de 1 (totalmente en desacuerdo) a 7 (totalmente de acuerdo).`,
      `**Índice de cada pilar:** promedio de sus afirmaciones llevado a porcentaje (promedio ÷ 7 × 100). **Índice general:** promedio de los 5 pilares; Propósito, cuando se mide, no entra.`,
      `**Zonas:** fortaleza desde 85%, zona media de 58% a 84,9% y riesgo por debajo de 58% (por debajo del punto neutro de la escala).`,
      `**Las culturas que nos habitan:** se miden con una afirmación cada una; su intensidad va de 0 a 100 y desde ${UMBRAL_PATRON} su sombra puede estar operando. En el pilar cuentan al revés.`,
      `**eNPS:** porcentaje de promotores (9 y 10) menos porcentaje de detractores (0 a 6). Va de −100 a +100.`,
      `**Anonimato:** no se muestran grupos con menos de ${MIN_SEGMENTO} respuestas ni respuestas individuales.`,
    ];
    let c = "", y = 220;
    puntos.forEach((p) => { const q = parrafo(80, y, p, { max: 120, size: 21, alto: 31 }); c += q.svg; y += q.h + 20; });
    c += txt(80, 800, `Culturómetro CUVICO · versión ${VERSION} del instrumento`, { size: 15, color: C.gris });
    paginas.push(pagina(ctx, "Cómo se calcula", "Metodología del Culturómetro", c));
  }

  // Armar el PDF
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [W, H], hotfixes: ["px_scaling"], compress: true });
  for (let i = 0; i < paginas.length; i++) {
    alAvanzar(i + 1, paginas.length);
    const { dataURL } = await G.svgADataURL(paginas[i], 1.25, "image/jpeg", 0.9);
    if (i > 0) pdf.addPage([W, H], "landscape");
    pdf.addImage(dataURL, "JPEG", 0, 0, W, H);
  }
  pdf.save(nombreArchivo(cfg, `Reporte${filtro ? " (" + filtro + ")" : ""}`, "pdf"));
  return paginas.length;
}
