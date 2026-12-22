// Cálculos del Culturómetro. Funciones puras: no tocan la pantalla.
import {
  PILARES, PATRONES, ENPS, ANTIGUEDAD, GRUPOS_ANTIGUEDAD, EDAD, MIN_SEGMENTO, UMBRAL_PATRON,
  pilaresActivos, itemsActivos, zonaDe, grupoAntiguedad, normalizar, listaValores,
} from "./instrumento.js";

const r1 = (x) => (x == null || isNaN(x) ? null : Math.round(x * 10) / 10);
const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

export function filtrar(resps, f = {}) {
  return resps.filter((r) =>
    (!f.area || r.area === f.area) &&
    (!f.antig || grupoAntiguedad(r.antig) === f.antig) &&
    (!f.edad || r.edad === f.edad));
}

function contar(resps, campo, opciones) {
  const out = opciones.map((o) => ({ key: o.key, label: o.label, n: 0 }));
  resps.forEach((r) => { const x = out.find((o) => o.key === r[campo]); if (x) x.n++; });
  return out;
}

function enpsDe(resps, key) {
  const vals = resps.map((r) => r.enps && r.enps[key]).filter((v) => Number.isInteger(v));
  const n = vals.length;
  const prom = vals.filter((v) => v >= 9).length;
  const pas = vals.filter((v) => v >= 7 && v <= 8).length;
  const det = vals.filter((v) => v <= 6).length;
  const dist = Array.from({ length: 11 }, (_, i) => vals.filter((v) => v === i).length);
  return {
    key, n, promotores: prom, pasivos: pas, detractores: det, dist,
    score: n ? Math.round(((prom - det) / n) * 100) : null,
    promedio: n ? r1(mean(vals)) : null,
    pctPromotores: n ? r1((prom / n) * 100) : null,
    pctPasivos: n ? r1((pas / n) * 100) : null,
    pctDetractores: n ? r1((det / n) * 100) : null,
  };
}

function etiquetaValor(texto, canon) {
  const k = normalizar(texto);
  if (canon.has(k)) return canon.get(k);
  const t = String(texto).trim();
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

function valoresDe(resps, campo, cfg) {
  const canon = new Map(listaValores(cfg).map((v) => [normalizar(v), v]));
  const cnt = new Map();
  resps.forEach((r) => {
    const vistos = new Set();
    (r[campo] || []).forEach((v) => {
      const k = normalizar(v);
      if (!k || vistos.has(k)) return;
      vistos.add(k);
      const cur = cnt.get(k) || { label: etiquetaValor(v, canon), n: 0 };
      cur.n++;
      cnt.set(k, cur);
    });
  });
  const n = resps.length;
  return [...cnt.entries()].map(([k, v]) => ({ key: k, label: v.label, n: v.n, pct: n ? r1((v.n / n) * 100) : 0 }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
}

export function calcular(resps, cfg) {
  const n = resps.length;
  const items = itemsActivos(cfg).map((it) => {
    const raw = resps.map((r) => r.items && r.items[it.id]).filter((v) => Number.isInteger(v) && v >= 1 && v <= 7);
    const sc = raw.map((v) => (it.sombra ? 8 - v : v));
    const m = mean(sc);
    const pct = m == null ? null : (m / 7) * 100;
    const o = {
      id: it.id, pilar: it.pilar, texto: it.texto, sombra: it.sombra || null, n: raw.length,
      promedio: r1(m), pct: r1(pct), sobre10: m == null ? null : Math.round((m / 7) * 100) / 10, zona: zonaDe(pct)?.key || null,
      dist: Array.from({ length: 7 }, (_, i) => raw.filter((v) => v === i + 1).length),
      fav: sc.filter((v) => v >= 5).length, neu: sc.filter((v) => v === 4).length, des: sc.filter((v) => v <= 3).length,
    };
    if (it.sombra) {
      const rm = mean(raw);
      o.intensidad = rm == null ? null : r1(((rm - 1) / 6) * 100);
      o.pctReconoce = raw.length ? r1((raw.filter((v) => v >= 5).length / raw.length) * 100) : null;
    }
    return o;
  });

  const pilares = pilaresActivos(cfg).map((p) => {
    const its = items.filter((i) => i.pilar === p.key && i.pct != null);
    const pct = its.length ? mean(its.map((i) => i.pct)) : null;
    const orden = [...its].sort((a, b) => b.pct - a.pct);
    const tot = its.reduce((a, i) => a + i.fav + i.neu + i.des, 0);
    const fav = its.reduce((a, i) => a + i.fav, 0), des = its.reduce((a, i) => a + i.des, 0);
    return {
      key: p.key, nombre: p.nombre, corto: p.corto, opcional: !!p.opcional,
      pctFav: tot ? r1((fav / tot) * 100) : null, pctDes: tot ? r1((des / tot) * 100) : null, pctNeu: tot ? r1(((tot - fav - des) / tot) * 100) : null,
      pct: r1(pct), sobre10: pct == null ? null : Math.round(pct) / 10, zona: zonaDe(pct)?.key || null,
      itemMax: orden[0]?.id || null, itemMin: orden[orden.length - 1]?.id || null,
    };
  });
  const nucleo = pilares.filter((p) => !p.opcional && p.pct != null);
  const indice = nucleo.length ? r1(mean(nucleo.map((p) => p.pct))) : null;
  // Respuestas favorables (5 a 7, con los ítems de cultura ya invertidos), sin el bloque de Propósito.
  const itsN = items.filter((i) => !pilaresActivos(cfg).find((p) => p.key === i.pilar)?.opcional);
  const totR = itsN.reduce((a, i) => a + i.fav + i.neu + i.des, 0);
  const favorables = totR ? {
    respuestas: totR,
    fav: r1((itsN.reduce((a, i) => a + i.fav, 0) / totR) * 100),
    neu: r1((itsN.reduce((a, i) => a + i.neu, 0) / totR) * 100),
    des: r1((itsN.reduce((a, i) => a + i.des, 0) / totR) * 100),
  } : null;

  const patrones = PATRONES.map((pt) => {
    const it = items.find((i) => i.id === pt.item);
    return {
      key: pt.key, nombre: pt.nombre, frase: pt.frase, luz: pt.luz, sombra: pt.sombra, item: pt.item,
      intensidad: it ? it.intensidad : null, pctReconoce: it ? it.pctReconoce : null,
      operando: it && it.intensidad != null ? it.intensidad >= UMBRAL_PATRON : false,
    };
  }).sort((a, b) => (b.intensidad ?? -1) - (a.intensidad ?? -1));

  const vividos = valoresDe(resps, "vividos", cfg);
  const faltantes = valoresDe(resps, "faltantes", cfg);
  // "En las dos listas": valores que están entre los 6 más mencionados de cada lista.
  const top6 = (l) => new Set(l.slice(0, 6).map((v) => v.key));
  const tv = top6(vividos), tf = top6(faltantes);
  const enAmbas = new Set([...tv].filter((k) => tf.has(k)));
  vividos.forEach((v) => (v.enAmbas = enAmbas.has(v.key)));
  faltantes.forEach((v) => (v.enAmbas = enAmbas.has(v.key)));

  const cambios = resps.filter((r) => r.cambio && r.cambio.trim()).map((r) => ({
    texto: r.cambio.trim(), area: r.area, antig: r.antig, fecha: r.t,
  }));

  const ordenItems = [...items].filter((i) => i.pct != null).sort((a, b) => b.pct - a.pct);

  return {
    n,
    total: cfg && cfg.total ? Number(cfg.total) : null,
    participacion: cfg && cfg.total ? r1((n / Number(cfg.total)) * 100) : null,
    demografia: {
      area: (cfg?.areas || []).map((a) => ({ key: a, label: a, n: resps.filter((r) => r.area === a).length })),
      antiguedad: contar(resps, "antig", ANTIGUEDAD),
      antiguedadGrupo: GRUPOS_ANTIGUEDAD.map((g) => ({ ...g, n: resps.filter((r) => grupoAntiguedad(r.antig) === g.key).length })),
      edad: contar(resps, "edad", EDAD),
    },
    indice, zonaIndice: zonaDe(indice)?.key || null, favorables,
    pilares, items, patrones,
    itemMasAlto: ordenItems[0] || null, itemMasBajo: ordenItems[ordenItems.length - 1] || null,
    enps: Object.fromEntries(ENPS.map((e) => [e.key, enpsDe(resps, e.key)])),
    valores: { vividos, faltantes },
    cambios,
  };
}

// Segmentos para "Señales para anticiparse": por antigüedad (grupos), área o edad.
export function segmentar(resps, cfg, dim) {
  let grupos;
  if (dim === "area") grupos = (cfg?.areas || []).map((a) => ({ key: a, label: a, f: (r) => r.area === a }));
  else if (dim === "edad") grupos = EDAD.map((e) => ({ key: e.key, label: e.label, f: (r) => r.edad === e.key }));
  else grupos = GRUPOS_ANTIGUEDAD.map((g) => ({ key: g.key, label: g.label, f: (r) => grupoAntiguedad(r.antig) === g.key }));
  return grupos.map((g) => {
    const sub = resps.filter(g.f);
    const visible = sub.length >= MIN_SEGMENTO;
    return { key: g.key, label: g.label, n: sub.length, visible, res: visible ? calcular(sub, cfg) : null };
  });
}

export { MIN_SEGMENTO, PILARES };
