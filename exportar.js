// Exportaciones: Excel con todas las tablas y archivo para preparar el informe con Claude.
import {
  VERSION, PILARES, PATRONES, ENPS, ANTIGUEDAD, EDAD, ZONAS, UMBRAL_PATRON, MIN_SEGMENTO,
  PREGUNTA_CAMBIO, itemsActivos, textoConEmpresa, grupoAntiguedad,
} from "./instrumento.js";
import { calcular, segmentar } from "./calculos.js";

const etAnt = (k) => ANTIGUEDAD.find((a) => a.key === k)?.label || k;
const etEdad = (k) => EDAD.find((e) => e.key === k)?.label || k;
const etZona = (k) => ZONAS.find((z) => z.key === k)?.nombre || "";
const nombrePatron = (k) => PATRONES.find((p) => p.key === k)?.nombre || "";

function descargar(blob, nombre) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function nombreArchivo(cfg, sufijo, ext) {
  const base = `Culturometro ${cfg.nombre} ${cfg.periodo || ""}`.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim();
  return `${base} - ${sufijo}.${ext}`;
}

export function exportarExcel(cfg, resps, filtroTexto) {
  const XLSX = window.XLSX;
  const R = calcular(resps, cfg);
  const wb = XLSX.utils.book_new();
  const hoja = (nombre, filas, anchos) => {
    const ws = XLSX.utils.aoa_to_sheet(filas);
    if (anchos) ws["!cols"] = anchos.map((w) => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, nombre);
  };
  const e = R.enps;
  hoja("Resumen", [
    ["Culturómetro CUVICO", cfg.nombre],
    ["Período", cfg.periodo || ""],
    ["Filtro aplicado", filtroTexto || "Toda la organización"],
    ["Respuestas", R.n],
    ["Total de integrantes", cfg.total || ""],
    ["Participación (%)", R.participacion ?? ""],
    [],
    ["Índice general (%)", R.indice, etZona(R.zonaIndice)],
    ["eNPS lugar de trabajo", e.trabajo.score],
    ["eNPS productos, servicios y soluciones", e.soluciones.score],
    ["Culturas cuya sombra puede estar operando", R.patrones.filter((p) => p.operando).map((p) => p.nombre).join(", ") || "Ninguno"],
    [],
    ["Fórmulas", "Porcentaje = promedio (1 a 7) ÷ 7 × 100. Sobre 10 = promedio ÷ 7 × 10. Pilar = promedio de sus ítems. Índice = promedio de los pilares (sin Propósito)."],
    ["", "Ítems de las culturas que nos habitan: puntaje invertido (8 − respuesta) para el pilar. Intensidad de la cultura = (promedio − 1) ÷ 6 × 100; puede estar operando desde " + UMBRAL_PATRON + "."],
    ["", "eNPS = % promotores (9-10) − % detractores (0-6). Zonas: Fortaleza ≥ 85%, Zona media 58% a 84,9%, Riesgo < 58%."],
    ["Versión del instrumento", VERSION],
  ], [34, 60, 18]);
  hoja("Pilares", [["Pilar", "Porcentaje", "Sobre 10", "Zona", "Bloque complementario"],
    ...R.pilares.map((p) => [p.nombre, p.pct, p.sobre10, etZona(p.zona), p.opcional ? "Sí" : "No"])], [30, 12, 10, 14, 20]);
  hoja("Ítems", [["Código", "Pilar", "Ítem", "Respuestas", "Promedio (1-7, ajustado)", "Sobre 10", "Porcentaje", "Zona", "Cultura que nos habita (invertido)", "Intensidad de la cultura", "% que lo reconoce"],
    ...R.items.map((i) => [i.id, PILARES.find((p) => p.key === i.pilar)?.corto, textoConEmpresa(i.texto, cfg.nombre), i.n, i.promedio, i.sobre10, i.pct, etZona(i.zona),
      i.sombra ? nombrePatron(i.sombra) : "", i.intensidad ?? "", i.pctReconoce ?? ""])], [8, 12, 80, 11, 14, 10, 11, 12, 24, 12, 12]);
  hoja("Culturas que nos habitan", [["Cultura", "Frase", "Intensidad (0-100)", "% que lo reconoce", "Puede estar operando", "Sombra", "Luz"],
    ...R.patrones.map((p) => [p.nombre, p.frase, p.intensidad, p.pctReconoce, p.operando ? "Sí" : "No", p.sombra, p.luz])], [26, 46, 16, 16, 18, 60, 50]);
  hoja("eNPS", [["Pregunta", "Respuestas", "Promotores", "Pasivos", "Detractores", "eNPS", "Promedio", ...Array.from({ length: 11 }, (_, i) => `Nota ${i}`)],
    ...ENPS.map((q) => { const x = e[q.key]; return [textoConEmpresa(q.texto, cfg.nombre), x.n, x.promotores, x.pasivos, x.detractores, x.score, x.promedio, ...x.dist]; })], [70, 11, 11, 9, 11, 8, 9]);
  hoja("Valores", [["Valores que se viven", "Menciones", "%", "", "Valores que hacen falta", "Menciones", "%"],
    ...Array.from({ length: Math.max(R.valores.vividos.length, R.valores.faltantes.length) }, (_, i) => {
      const a = R.valores.vividos[i], b = R.valores.faltantes[i];
      return [a?.label || "", a?.n ?? "", a?.pct ?? "", "", b?.label || "", b?.n ?? "", b?.pct ?? ""];
    })], [26, 11, 8, 3, 26, 11, 8]);
  hoja("Una cosa a cambiar", [[PREGUNTA_CAMBIO, "Área", "Antigüedad"], ...R.cambios.map((c) => [c.texto, c.area, etAnt(c.antig)])], [90, 18, 16]);
  for (const [dim, nombre] of [["antiguedad", "Señales por antigüedad"], ["area", "Señales por área"], ["edad", "Señales por edad"]]) {
    const segs = segmentar(resps, cfg, dim);
    hoja(nombre, [["Pilar", ...segs.map((g) => `${g.label} (${g.n})`)],
      ...R.pilares.map((p) => [p.nombre, ...segs.map((g) => (g.visible ? g.res.pilares.find((x) => x.key === p.key)?.pct : `menos de ${MIN_SEGMENTO}`))]),
      ["eNPS lugar de trabajo", ...segs.map((g) => (g.visible ? g.res.enps.trabajo.score : ""))]], [30, ...segs.map(() => 18)]);
  }
  const its = itemsActivos(cfg);
  hoja("Respuestas", [["N°", "Área", "Antigüedad", "Edad", ...its.map((i) => i.id), "eNPS trabajo", "eNPS soluciones", "Valores que se viven", "Valores que hacen falta", "Una cosa a cambiar"],
    ...resps.map((r, k) => [k + 1, r.area, etAnt(r.antig), etEdad(r.edad), ...its.map((i) => r.items?.[i.id] ?? ""), r.enps?.trabajo ?? "", r.enps?.soluciones ?? "",
      (r.vividos || []).join(", "), (r.faltantes || []).join(", "), r.cambio || ""])]);
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  descargar(new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), nombreArchivo(cfg, "Resultados", "xlsx"));
}

// Archivo para el informe: resultados ya calculados + instrumento + respuestas anónimas.
export function exportarParaInforme(cfg, resps) {
  const compacto = (res) => res && {
    n: res.n, indice: res.indice,
    pilares: res.pilares.map((p) => ({ pilar: p.nombre, pct: p.pct, zona: p.zona })),
    enps: { trabajo: res.enps.trabajo.score, soluciones: res.enps.soluciones.score },
    patrones: res.patrones.map((p) => ({ patron: p.nombre, intensidad: p.intensidad })),
  };
  const R = calcular(resps, cfg);
  const data = {
    herramienta: "Culturómetro CUVICO",
    version_instrumento: VERSION,
    generado: new Date().toISOString(),
    organizacion: { nombre: cfg.nombre, codigo: cfg.codigo, periodo: cfg.periodo || null, total_integrantes: cfg.total || null, areas: cfg.areas, bloque_proposito: !!cfg.proposito },
    metodo: {
      escala: "1 = Totalmente en desacuerdo, 7 = Totalmente de acuerdo",
      porcentaje: "promedio ÷ 7 × 100; sobre 10 = promedio ÷ 7 × 10",
      pilar: "promedio de los porcentajes de sus ítems",
      indice_general: "promedio de los pilares, sin el bloque de Propósito",
      zonas: "Fortaleza ≥ 85%; Zona media 58% a 84,9%; Riesgo < 58%",
      culturas_que_nos_habitan: `los ítems de las culturas que nos habitan puntúan invertido (8 − respuesta) en su pilar; intensidad = (promedio − 1) ÷ 6 × 100; puede estar operando desde ${UMBRAL_PATRON}`,
      enps: "% promotores (9-10) − % detractores (0-6)",
      anonimato: `no se informan segmentos con menos de ${MIN_SEGMENTO} respuestas`,
    },
    instrumento: itemsActivos(cfg).map((i) => ({ id: i.id, pilar: PILARES.find((p) => p.key === i.pilar).nombre, texto: textoConEmpresa(i.texto, cfg.nombre), patron: i.sombra ? nombrePatron(i.sombra) : null })),
    patrones_definicion: PATRONES.map(({ nombre, frase, sombra, luz, item }) => ({ nombre, frase, sombra, luz, item })),
    resultados: R,
    segmentos: Object.fromEntries(["antiguedad", "area", "edad"].map((dim) => [dim, segmentar(resps, cfg, dim).map((g) => ({ grupo: g.label, n: g.n, resultados: g.visible ? compacto(g.res) : null }))])),
    respuestas_anonimas: resps.map((r) => ({ area: r.area, antiguedad: etAnt(r.antig), grupo_antiguedad: grupoAntiguedad(r.antig), edad: etEdad(r.edad), items: r.items, enps: r.enps, vividos: r.vividos, faltantes: r.faltantes, cambio: r.cambio || "" })),
  };
  descargar(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), nombreArchivo(cfg, "Para informe", "json"));
}
