// Respuestas simuladas para la organización de prueba. Nunca se mezclan con datos reales.
import { itemsActivos, ANTIGUEDAD, EDAD, VALORES_BASE } from "../../../public/js/instrumento.js";

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const DEMO_CONFIG = {
  codigo: "DEMO",
  nombre: "Organización de prueba",
  saludo: "Hola, querido integrante",
  areas: ["Administrativo", "Comercial", "Operativo", "Mercadeo"],
  total: 70,
  periodo: "Prueba",
  proposito: true,
  valoresPropios: [],
  abierta: true,
  demo: true,
};

export function generarDemo(n = 60, seed = 2026) {
  const rand = rng(seed);
  const pick = (arr, w) => {
    const tot = w.reduce((a, b) => a + b, 0);
    let x = rand() * tot;
    for (let i = 0; i < arr.length; i++) { if ((x -= w[i]) < 0) return arr[i]; }
    return arr[arr.length - 1];
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // sesgos por pilar (positivo = más alto) y fuerza de cada sombra
  const sesgoPilar = { proposito: 0.2, liderazgo: 0.3, ambiente: 0.1, desarrollo: 0.2, estructura: -0.4, clientes: 0.5 };
  const sombra = { invisible: 4.6, bombero: 4.3, atajo: 3.6, todos: 3.4, noarea: 2.9, siatodo: 2.6 };
  const cambiosEj = [
    "Que la comunicación entre áreas sea más clara y no todo llegue por WhatsApp.",
    "Que los líderes reconozcan más el trabajo bien hecho, no solo los errores.",
    "Definir quién decide qué, para no esperar semanas una aprobación.",
    "Más espacios de integración entre equipos durante el año.",
    "Respetar los horarios de descanso y no escribir fuera del horario.",
    "Capacitar a la gente nueva antes de que empiece a atender clientes.",
    "Que las reuniones terminen con acuerdos claros y responsables.",
    "Planear mejor las aperturas para no resolver todo a última hora.",
    "", "", "",
  ];
  const items = itemsActivos(DEMO_CONFIG);
  const out = [];
  const base = Date.parse("2026-12-01T13:00:00Z");
  for (let i = 0; i < n; i++) {
    const antig = pick(ANTIGUEDAD.map((a) => a.key), [24, 14, 15, 5, 4]);
    const edad = pick(EDAD.map((e) => e.key), [28, 20, 8, 3, 1, 0]);
    const area = pick(DEMO_CONFIG.areas, [10, 8, 32, 6]);
    const desgaste = { "0-6m": 0.4, "7-12m": 0.2, "1-3a": -0.5, "3-5a": -0.8, "5+a": -1.0 }[antig];
    const persona = (rand() - 0.5) * 1.4;
    const resp = { items: {}, enps: {} };
    items.forEach((it) => {
      let v;
      if (it.sombra) v = sombra[it.sombra] - desgaste * 0.6 + (rand() - 0.5) * 2.6;
      else v = 5.6 + (sesgoPilar[it.pilar] || 0) + desgaste + persona + (rand() - 0.5) * 1.8;
      resp.items[it.id] = clamp(Math.round(v), 1, 7);
    });
    resp.enps.trabajo = clamp(Math.round(8.2 + desgaste * 1.6 + persona + (rand() - 0.5) * 3), 0, 10);
    resp.enps.soluciones = clamp(Math.round(7.6 + desgaste + (rand() - 0.5) * 4), 0, 10);
    const vivPool = ["Respeto", "Respeto", "Respeto", "Responsabilidad", "Responsabilidad", "Honestidad", "Compromiso", "Empatía", "Trabajo en equipo", "Alegría", "Orientación al cliente"];
    const falPool = ["Comunicación", "Comunicación", "Comunicación", "Empatía", "Reconocimiento", "Reconocimiento", "Coherencia", "Compromiso", "Trabajo en equipo", "Confianza", "Autonomía"];
    const tres = (pool) => { const s = new Set(); while (s.size < 3) s.add(rand() < 0.08 ? VALORES_BASE[Math.floor(rand() * VALORES_BASE.length)] : pool[Math.floor(rand() * pool.length)]); return [...s]; };
    out.push({
      id: `demo-${String(i + 1).padStart(3, "0")}`,
      t: new Date(base + i * 47 * 60 * 1000).toISOString(),
      v: "3.0", area, antig, edad,
      items: resp.items, enps: resp.enps,
      vividos: tres(vivPool), faltantes: tres(falPool),
      cambio: cambiosEj[Math.floor(rand() * cambiosEj.length)],
    });
  }
  return out;
}
