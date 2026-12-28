// Culturómetro CUVICO — definición del instrumento (versión 3, diciembre 2026).
// Este archivo es la fuente única: lo usan la encuesta, el panel y el servidor.
// Si se cambia un ítem, subir VERSION para que las mediciones queden identificadas.

export const VERSION = "3.0";

export const ESCALA = { min: 1, max: 7, izq: "Totalmente en desacuerdo", der: "Totalmente de acuerdo" };

// Zonas sobre el porcentaje (promedio ÷ 7 × 100), iguales a las de los informes anteriores.
export const ZONAS = [
  { key: "fortaleza", nombre: "Fortaleza", desde: 85, color: "#1E9E5A" },
  { key: "media", nombre: "Zona media", desde: 58, color: "#E8A317" },
  { key: "riesgo", nombre: "Riesgo", desde: 0, color: "#D64545" },
];

export const UMBRAL_PATRON = 50; // "puede estar operando" desde 50 (escala 0–100)
export const MIN_SEGMENTO = 5; // anonimato: no se muestran grupos con menos respuestas

export const ANTIGUEDAD = [
  { key: "0-6m", label: "0 a 6 meses", grupo: "menos1" },
  { key: "7-12m", label: "7 a 12 meses", grupo: "menos1" },
  { key: "1-3a", label: "1 a 3 años", grupo: "1a3" },
  { key: "3-5a", label: "3 a 5 años", grupo: "mas3" },
  { key: "5+a", label: "Más de 5 años", grupo: "mas3" },
];
export const GRUPOS_ANTIGUEDAD = [
  { key: "menos1", label: "Menos de 1 año" },
  { key: "1a3", label: "1 a 3 años" },
  { key: "mas3", label: "Más de 3 años" },
];

export const EDAD = [
  { key: "18-24", label: "18 a 24 años" },
  { key: "25-34", label: "25 a 34 años" },
  { key: "35-44", label: "35 a 44 años" },
  { key: "45-54", label: "45 a 54 años" },
  { key: "55-64", label: "55 a 64 años" },
  { key: "65+", label: "65 años o más" },
];

// Pilares. "opcional: true" = se activa por empresa y no entra en el índice general.
export const PILARES = [
  {
    key: "proposito", nombre: "Propósito y Coherencia", corto: "Propósito", bloque: "Nuestro propósito", opcional: true,
    items: [
      { id: "P1", texto: "Conozco claramente el propósito de {E}: su \"para qué\" más allá de ganar dinero." },
      { id: "P2", texto: "Siento que mi trabajo tiene un significado que va más allá de cumplir mis funciones." },
      { id: "P3", texto: "El propósito de {E} guía las decisiones del día a día, no solo aparece en presentaciones." },
      { id: "P4", texto: "Lo que se reconoce o premia aquí coincide con los comportamientos que se dice valorar." },
    ],
  },
  {
    key: "liderazgo", nombre: "Claridad del Liderazgo", corto: "Liderazgo", bloque: "Nuestro liderazgo",
    items: [
      { id: "L1", texto: "Mi líder define con claridad las prioridades y lo que significa hacer bien mi trabajo." },
      { id: "L2", texto: "Mi líder escucha y toma en serio puntos de vista diferentes al suyo." },
      { id: "L3", texto: "Mi líder me permite actuar con autonomía en mi rol y confía en mi criterio." },
      { id: "L4", texto: "Mi líder me da retroalimentación a tiempo para mejorar mi desempeño." },
      { id: "L5", texto: "Mi líder promueve que el equipo colabore y trabaje de forma articulada." },
      { id: "L6", texto: "Cuando alguien quiere que algo se resuelva rápido, va directo a la Dirección sin pasar por su líder.", sombra: "atajo" },
    ],
  },
  {
    key: "ambiente", nombre: "Claridad del Ambiente", corto: "Ambiente", bloque: "Nuestro ambiente",
    items: [
      { id: "A1", texto: "Puedo reconocer un error sin temor a represalias o mal trato." },
      { id: "A2", texto: "Puedo expresar desacuerdos o alertar riesgos sin temor a consecuencias negativas." },
      { id: "A3", texto: "Cuando algo falla entre áreas, la primera conversación es sobre quién tuvo la culpa y no sobre cómo resolverlo.", sombra: "noarea" },
      { id: "A4", texto: "Las reuniones en las que participo son productivas y terminan con acuerdos claros." },
      { id: "A5", texto: "Mi equipo me respalda cuando lo necesito." },
    ],
  },
  {
    key: "desarrollo", nombre: "Prácticas de Desarrollo", corto: "Desarrollo", bloque: "Nuestro desarrollo",
    items: [
      { id: "D1", texto: "Tengo oportunidades reales para aprender y desarrollar habilidades útiles para mi trabajo." },
      { id: "D2", texto: "Mi trabajo me permite crecer profesionalmente." },
      { id: "D3", texto: "Aquí se conocen y se aprovechan mis fortalezas." },
      { id: "D4", texto: "Se tienen en cuenta mis motivaciones e intereses en las decisiones sobre mi desarrollo." },
      { id: "D5", texto: "Aquí se nota más un error que el esfuerzo: cuando las cosas salen bien, casi nadie lo dice.", sombra: "invisible" },
    ],
  },
  {
    key: "estructura", nombre: "Claridad de Estructuras", corto: "Estructura", bloque: "Nuestra estructura",
    items: [
      { id: "E1", texto: "Tengo claridad sobre mi rol y mis responsabilidades." },
      { id: "E2", texto: "Los procesos entre áreas están definidos para evitar reprocesos." },
      { id: "E3", texto: "Sé cómo se evalúa mi desempeño y lo converso periódicamente con mi líder." },
      { id: "E4", texto: "Sé cuándo, con quién y por qué canal comunicarme cuando surge algo importante." },
      { id: "E5", texto: "En mi área hay temas importantes en los que no está claro quién decide y quién responde por el resultado.", sombra: "todos" },
      { id: "E6", texto: "Aquí vivimos apagando incendios: lo urgente casi siempre le gana a lo planeado.", sombra: "bombero" },
    ],
  },
  {
    key: "clientes", nombre: "Deleite del Cliente", corto: "Clientes", bloque: "Nuestra relación con los clientes",
    items: [
      { id: "C1", texto: "Priorizamos decisiones que mejoran la experiencia del cliente." },
      { id: "C2", texto: "Respondemos a tiempo y con calidad cuando un cliente tiene un problema o una necesidad." },
      { id: "C3", texto: "Usamos lo que dicen los clientes para mejorar de forma visible." },
      { id: "C4", texto: "En mi área nos enteramos de lo que opinan los clientes sobre nuestro servicio." },
      { id: "C5", texto: "Asumimos compromisos con los clientes sin consultar lo que le cuestan al equipo que tiene que cumplirlos.", sombra: "siatodo" },
    ],
  },
];

// "Las culturas que nos habitan": las 6 culturas de sombra del Autodiagnóstico Liderazgo VIDA, generalizadas.
export const PATRONES = [
  { key: "bombero", nombre: "Cultura del bombero", frase: "El que apaga el incendio es el héroe.", item: "E6",
    sombra: "La urgencia se vuelve forma de trabajo: poca anticipación y todo depende de quien rescata.",
    luz: "Compromiso y capacidad de respuesta cuando la operación lo exige." },
  { key: "atajo", nombre: "Cultura del atajo", frase: "Si quieres que algo pase, escríbele al director.", item: "L6",
    sombra: "Los líderes intermedios pierden autoridad y se rompe la cadena de coordinación.",
    luz: "Cercanía y accesibilidad de la Dirección." },
  { key: "todos", nombre: "Cultura del \"todos hacemos de todo\"", frase: "Todos ayudamos… y nadie es dueño.", item: "E5",
    sombra: "Roles difusos, reprocesos y desgaste de las personas más comprometidas.",
    luz: "Solidaridad y disposición a ayudar." },
  { key: "noarea", nombre: "Cultura del \"no fue mi área\"", frase: "Si algo falla, fue la otra área.", item: "A3",
    sombra: "Fricción entre áreas, sensación de injusticia y un cliente que ve partes en lugar de un aliado.",
    luz: "Sentido de pertenencia y cuidado del propio equipo." },
  { key: "siatodo", nombre: "Cultura del \"sí a todo\"", frase: "Al cliente nunca se le dice que no, aunque lo pague el equipo.", item: "C5",
    sombra: "Desgaste del equipo, acuerdos frágiles y un servicio que depende del sobreesfuerzo.",
    luz: "Vocación de servir al cliente." },
  { key: "invisible", nombre: "Cultura del esfuerzo invisible", frase: "Aquí se nota el error, no el esfuerzo.", item: "D5",
    sombra: "Falta de reconocimiento, desmotivación y personas que dejan de proponer.",
    luz: "Un equipo que trabaja sin necesidad de aplausos." },
];

export const ENPS = [
  { key: "trabajo", texto: "¿Qué tan probable es que recomiendes a {E} a un familiar o amigo como lugar de trabajo?" },
  { key: "soluciones", texto: "¿Qué tan probable es que recomiendes a un familiar o amigo los productos, servicios y soluciones de {E}?" },
];

export const VALORES_BASE = [
  "Respeto", "Responsabilidad", "Honestidad", "Compromiso", "Empatía", "Trabajo en equipo",
  "Comunicación", "Reconocimiento", "Coherencia", "Confianza", "Orientación al cliente",
  "Actitud de servicio", "Proactividad", "Alegría", "Autonomía",
];
export const VALORES_A_ELEGIR = 3;

export const PREGUNTA_CAMBIO = "Si pudieras cambiar una sola cosa en los próximos 90 días para mejorar la cultura, ¿qué cambiarías?";

// ---------- utilidades ----------
export function pilaresActivos(cfg) {
  return PILARES.filter((p) => !p.opcional || (cfg && cfg.proposito));
}
export function itemsActivos(cfg) {
  return pilaresActivos(cfg).flatMap((p) => p.items.map((it) => ({ ...it, pilar: p.key })));
}
export function textoConEmpresa(t, nombre) {
  return t.split("{E}").join(nombre || "la compañía");
}
export function listaValores(cfg) {
  const propios = (cfg && cfg.valoresPropios) || [];
  const set = new Map();
  [...propios, ...VALORES_BASE].forEach((v) => {
    const k = normalizar(v);
    if (k && !set.has(k)) set.set(k, v.trim());
  });
  return [...set.values()];
}
export function normalizar(s) {
  return String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
}
export function zonaDe(pct) {
  if (pct == null || isNaN(pct)) return null;
  return ZONAS.find((z) => pct >= z.desde);
}
export function grupoAntiguedad(key) {
  const a = ANTIGUEDAD.find((x) => x.key === key);
  return a ? a.grupo : null;
}
