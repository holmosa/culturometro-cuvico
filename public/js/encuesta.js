// Encuesta del Culturómetro: una pregunta por pantalla, pensada para el celular.
import {
  ESCALA, ANTIGUEDAD, EDAD, ENPS, VALORES_A_ELEGIR, PREGUNTA_CAMBIO,
  pilaresActivos, textoConEmpresa,
} from "./instrumento.js";

const $app = document.getElementById("app");
const $prog = document.getElementById("progreso");
const $atras = document.getElementById("atras");
const $contador = document.getElementById("contador");
const $marca = document.getElementById("marca-cliente");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const codigo = (new URLSearchParams(location.search).get("e") || "").toUpperCase();
const CLAVE_LOCAL = `culturometro:${codigo}`;

// Íconos de línea (24×24) para cada bloque
const ICONOS = {
  datos: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  proposito: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  liderazgo: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  ambiente: '<path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M19 9h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-3.5-3"/>',
  desarrollo: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  estructura: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  clientes: '<path d="M12 20s-7.5-4.6-9.3-9.2C1.6 7.9 3.4 4.5 6.7 4.5c2 0 3.4 1.1 4.3 2.4.9-1.3 2.3-2.4 4.3-2.4 3.3 0 5.1 3.4 4 6.3C19.5 15.4 12 20 12 20z"/>',
  recomendacion: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  valores: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 6 3-6M12 9v12"/>',
  cambio: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
};
const icono = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONOS[k] || ICONOS.datos}</svg>`;

const SUBTITULOS = {
  proposito: "Sobre el para qué de {E}",
  liderazgo: "Sobre cómo te lidera tu líder directo",
  ambiente: "Sobre cómo nos tratamos y trabajamos juntos",
  desarrollo: "Sobre tu aprendizaje y tu crecimiento",
  estructura: "Sobre roles, procesos y forma de organizarnos",
  clientes: "Sobre cómo cuidamos a nuestros clientes",
};

let cfg = null;
let pasos = [];
let bloques = [];
let estado = { paso: 0, resp: nuevaRespuesta() };
let direccion = 1;

function nuevaRespuesta() {
  return { area: null, antig: null, edad: null, items: {}, enps: {}, vividos: [], faltantes: [], cambio: "" };
}
function guardar() { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify({ ...estado, version: cfg?.version })); } catch {} }
function leerGuardado() { try { return JSON.parse(localStorage.getItem(CLAVE_LOCAL) || "null"); } catch { return null; } }
function marcarEnviada() { try { localStorage.setItem(CLAVE_LOCAL + ":enviada", new Date().toISOString()); localStorage.removeItem(CLAVE_LOCAL); } catch {} }
function yaEnviada() { try { return localStorage.getItem(CLAVE_LOCAL + ":enviada"); } catch { return null; } }

function construirPasos() {
  const E = cfg.nombre;
  const p = [{ tipo: "inicio" }];
  bloques = [];
  const nuevoBloque = (key, titulo, sub, cant) => {
    const b = { key, titulo, sub: textoConEmpresa(sub, E), cant, n: bloques.length };
    bloques.push(b);
    p.push({ tipo: "bloque", b });
    return b;
  };
  let b = nuevoBloque("datos", "Sobre ti", "3 datos rápidos para agrupar los resultados. Nadie verá respuestas individuales.", 3);
  p.push({ tipo: "opcion", b, i: 1, campo: "area", titulo: "¿En qué área trabajas?", opciones: cfg.areas.map((a) => ({ key: a, label: a })) });
  p.push({ tipo: "opcion", b, i: 2, campo: "antig", titulo: `¿Cuánto tiempo llevas en ${E}?`, opciones: ANTIGUEDAD });
  p.push({ tipo: "opcion", b, i: 3, campo: "edad", titulo: "¿Cuál es tu edad?", opciones: EDAD });
  pilaresActivos(cfg).forEach((pil) => {
    const bb = nuevoBloque(pil.key, pil.bloque, SUBTITULOS[pil.key] || "", pil.items.length);
    pil.items.forEach((it, i) => p.push({ tipo: "item", b: bb, id: it.id, texto: textoConEmpresa(it.texto, E), i: i + 1 }));
  });
  b = nuevoBloque("recomendacion", "Recomendación", "2 preguntas rápidas, de 0 a 10", 2);
  ENPS.forEach((e, i) => p.push({ tipo: "enps", b, i: i + 1, key: e.key, texto: textoConEmpresa(e.texto, E) }));
  b = nuevoBloque("valores", "Valores", "Lo que se vive hoy y lo que hace falta", 2);
  p.push({ tipo: "valores", b, i: 1, campo: "vividos", titulo: `Elige ${VALORES_A_ELEGIR} valores que se viven a diario en ${E}`, ayuda: "Piensa en lo que realmente ves en el comportamiento de las personas, no en lo que dice la pared." });
  p.push({ tipo: "valores", b, i: 2, campo: "faltantes", titulo: `Elige ${VALORES_A_ELEGIR} valores que deberían existir en ${E} y hoy no están presentes`, ayuda: "Puedes repetir alguno de la lista anterior si sientes que se vive en unos equipos y falta en otros." });
  p.push({ tipo: "cambio", b: { key: "cambio", titulo: "Para terminar", cant: 1 }, i: 1 });
  return p;
}

const esPregunta = (p) => !["inicio", "bloque"].includes(p.tipo);
const totalPreguntas = () => pasos.filter(esPregunta).length;
function numeroPregunta(idx) { return pasos.slice(0, idx + 1).filter(esPregunta).length; }

function modoHero(on) { document.body.classList.toggle("hero", on); }
function actualizarBarra() {
  const n = estado.paso;
  const p = pasos[n];
  $prog.style.width = `${Math.min(100, (numeroPregunta(n) / totalPreguntas()) * 100)}%`;
  $atras.classList.toggle("oculto", n === 0);
  $contador.textContent = p && esPregunta(p) ? `${numeroPregunta(n)} de ${totalPreguntas()}` : "";
  modoHero(!p || !esPregunta(p));
}

function ir(paso, dir = 1) {
  direccion = dir;
  estado.paso = Math.max(0, Math.min(pasos.length - 1, paso));
  guardar();
  render();
  window.scrollTo({ top: 0 });
}
const siguiente = () => ir(estado.paso + 1, 1);
$atras.addEventListener("click", () => ir(estado.paso - 1, -1));

function pantalla(html) {
  $app.innerHTML = `<section class="pantalla ${direccion < 0 ? "vuelve" : ""}">${html}</section>`;
  return $app.firstElementChild;
}
function cabBloque(p) {
  const b = p.b;
  const puntos = b.cant > 1 && b.cant <= 8 ? `<div class="puntos">${Array.from({ length: b.cant }, (_, k) => `<i class="${k + 1 < p.i ? "ok" : k + 1 === p.i ? "act" : ""}"></i>`).join("")}</div>` : "";
  return `<div class="cab-bloque"><div class="ico-bloque">${icono(b.key)}</div><div class="t">${esc(b.titulo)}${b.cant > 1 ? `<small>${p.i} de ${b.cant}</small>` : ""}</div>${puntos}</div>`;
}
function tarjeta(p, cuerpo) { return `<div class="tarjeta-preg">${cabBloque(p)}${cuerpo}</div>`; }

function render() {
  actualizarBarra();
  const p = pasos[estado.paso];
  const r = estado.resp;
  if (p.tipo === "inicio") return renderInicio();
  if (p.tipo === "bloque") return renderBloque(p.b);
  if (p.tipo === "opcion") {
    const el = pantalla(tarjeta(p, `
      <h2 class="enunciado">${esc(p.titulo)}</h2>
      <div class="opciones">${p.opciones.map((o) => `<button class="opcion ${r[p.campo] === o.key ? "sel" : ""}" data-k="${esc(o.key)}"><span>${esc(o.label)}</span><span class="check"></span></button>`).join("")}</div>`));
    el.querySelectorAll(".opcion").forEach((b) => b.addEventListener("click", () => {
      r[p.campo] = b.dataset.k;
      el.querySelectorAll(".opcion").forEach((x) => x.classList.toggle("sel", x === b));
      guardar(); setTimeout(siguiente, 230);
    }));
    return;
  }
  if (p.tipo === "item") {
    const v = r.items[p.id];
    const el = pantalla(tarjeta(p, `
      <p class="enunciado">${esc(p.texto)}</p>
      <div class="escala" role="radiogroup">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button role="radio" aria-checked="${v === n}" class="${v === n ? "sel" : ""}" data-v="${n}">${n}</button>`).join("")}</div>
      <div class="gradiente"></div>
      <div class="extremos"><span>${ESCALA.izq}</span><span>${ESCALA.der}</span></div>
      ${v ? `<div class="acciones"><button class="btn sec" id="seguir">Siguiente</button></div>` : ""}`));
    el.querySelectorAll(".escala button").forEach((b) => b.addEventListener("click", () => {
      r.items[p.id] = Number(b.dataset.v);
      el.querySelectorAll(".escala button").forEach((x) => x.classList.toggle("sel", x === b));
      guardar(); setTimeout(siguiente, 260);
    }));
    el.querySelector("#seguir")?.addEventListener("click", siguiente);
    return;
  }
  if (p.tipo === "enps") {
    const v = r.enps[p.key];
    const el = pantalla(tarjeta(p, `
      <p class="enunciado">${esc(p.texto)}</p>
      <div class="nps">${Array.from({ length: 11 }, (_, n) => `<button class="${v === n ? "sel" : ""}" data-v="${n}">${n}</button>`).join("")}</div>
      <div class="extremos"><span>0 · Nada probable</span><span>10 · Muy probable</span></div>
      ${v != null ? `<div class="acciones"><button class="btn sec" id="seguir">Siguiente</button></div>` : ""}`));
    el.querySelectorAll(".nps button").forEach((b) => b.addEventListener("click", () => {
      r.enps[p.key] = Number(b.dataset.v);
      el.querySelectorAll(".nps button").forEach((x) => x.classList.toggle("sel", x === b));
      guardar(); setTimeout(siguiente, 260);
    }));
    el.querySelector("#seguir")?.addEventListener("click", siguiente);
    return;
  }
  if (p.tipo === "valores") return renderValores(p);
  if (p.tipo === "cambio") return renderCambio(p);
}

function renderInicio() {
  const previo = leerGuardado();
  const enCurso = previo && previo.paso > 0 && previo.version === cfg.version;
  const el = pantalla(`
    <div class="portada">
      <div class="eyebrow">Culturómetro</div>
      <h1>${esc(cfg.saludo || "¡Hola!")}</h1>
      <div class="regla"></div>
      <p>Queremos conocer cómo vivimos la cultura en <b>${esc(cfg.nombre)}</b>, para cuidar lo que nos hace bien y mejorar lo que nos frena.</p>
      <p>Responde pensando en tu día a día real, no en cómo debería ser.</p>
      <div class="datos-rapidos"><div><b>8 minutos</b>aproximadamente</div><div><b>Anónima</b>nadie ve respuestas individuales</div></div>
    </div>
    <div class="acciones">
      ${enCurso ? `<button class="btn acento" id="continuar">Continuar donde quedé</button><button class="btn sec" id="empezar">Empezar de nuevo</button>` : `<button class="btn acento" id="empezar">Comenzar</button>`}
    </div>`);
  el.querySelector("#empezar").addEventListener("click", () => { estado = { paso: 0, resp: nuevaRespuesta() }; ir(1); });
  el.querySelector("#continuar")?.addEventListener("click", () => { estado = { paso: previo.paso, resp: previo.resp }; ir(previo.paso); });
}

function renderBloque(b) {
  const el = pantalla(`
    <div class="portada">
      <div class="ico-grande">${icono(b.key)}</div>
      <span class="paso-bloque" style="align-self:flex-start">Parte ${b.n + 1} de ${bloques.length}</span>
      <h1>${esc(b.titulo)}</h1>
      <div class="regla"></div>
      <p>${esc(b.sub)}</p>
      ${b.key !== "datos" && b.key !== "recomendacion" && b.key !== "valores" ? `<p style="font-size:.95rem;opacity:.85">${b.cant} afirmaciones. Marca de 1 a 7 cuánto estás de acuerdo con cada una.</p>` : ""}
      <div class="mapa-bloques">${bloques.map((x) => `<i class="${x.n < b.n ? "ok" : x.n === b.n ? "act" : ""}"></i>`).join("")}</div>
    </div>
    <div class="acciones"><button class="btn acento" id="seguir">${b.n === 0 ? "Empezar" : "Continuar"}</button></div>`);
  el.querySelector("#seguir").addEventListener("click", siguiente);
}

function renderValores(p) {
  const r = estado.resp;
  const lista = r[p.campo];
  const base = cfg.valores;
  const extras = lista.filter((v) => !base.some((b) => b.toLowerCase() === v.toLowerCase()));
  const todos = [...base, ...extras];
  const lleno = lista.length >= VALORES_A_ELEGIR;
  const el = pantalla(tarjeta(p, `
    <p class="enunciado">${esc(p.titulo)}</p>
    <p class="ayuda">${esc(p.ayuda)}</p>
    <div class="valores">
      ${todos.map((v) => { const s = lista.includes(v); return `<button class="valor ${s ? "sel" : ""}" data-v="${esc(v)}" ${!s && lleno ? "disabled" : ""}>${esc(v)}</button>`; }).join("")}
      <button class="valor otro" id="otro" ${lleno ? "disabled" : ""}>+ Otro</button>
    </div>
    <div class="otro-caja oculto" id="otro-caja"><input id="otro-txt" maxlength="40" placeholder="Escribe el valor"><button class="btn chico" id="otro-ok">Agregar</button></div>
    <p class="cuenta-valores">${Array.from({ length: VALORES_A_ELEGIR }, (_, k) => `<i class="${k < lista.length ? "ok" : ""}"></i>`).join("")}<span>${lleno ? "¡Listo!" : `Elegidos: ${lista.length} de ${VALORES_A_ELEGIR}`}</span></p>
    <div class="acciones"><button class="btn" id="seguir" ${lleno ? "" : "disabled"}>Siguiente</button></div>`));
  const repintar = () => { guardar(); direccion = 0; renderValores(p); $app.firstElementChild.style.animation = "none"; };
  el.querySelectorAll(".valor[data-v]").forEach((b) => b.addEventListener("click", () => {
    const v = b.dataset.v;
    const i = lista.indexOf(v);
    if (i >= 0) lista.splice(i, 1); else if (lista.length < VALORES_A_ELEGIR) lista.push(v);
    repintar();
  }));
  el.querySelector("#otro").addEventListener("click", () => { el.querySelector("#otro-caja").classList.remove("oculto"); el.querySelector("#otro-txt").focus(); });
  const agregar = () => {
    const t = el.querySelector("#otro-txt").value.trim();
    if (!t || lista.length >= VALORES_A_ELEGIR) return;
    const existente = todos.find((x) => x.toLowerCase() === t.toLowerCase());
    if (!lista.includes(existente || t)) lista.push(existente || t);
    repintar();
  };
  el.querySelector("#otro-ok").addEventListener("click", agregar);
  el.querySelector("#otro-txt").addEventListener("keydown", (e) => { if (e.key === "Enter") agregar(); });
  el.querySelector("#seguir").addEventListener("click", siguiente);
}

function renderCambio(p) {
  const r = estado.resp;
  const el = pantalla(tarjeta(p, `
    <p class="enunciado">${esc(PREGUNTA_CAMBIO)}</p>
    <p class="ayuda">Es opcional, pero tu idea nos ayuda mucho.</p>
    <textarea id="cambio" maxlength="1000" placeholder="Escribe aquí tu respuesta">${esc(r.cambio)}</textarea>
    <p class="error-envio oculto" id="err"></p>
    <div class="acciones"><button class="btn acento" id="enviar">Enviar mis respuestas</button></div>`));
  const ta = el.querySelector("#cambio");
  ta.addEventListener("input", () => { r.cambio = ta.value; guardar(); });
  el.querySelector("#enviar").addEventListener("click", enviar);
}

function primerPasoIncompleto() {
  const r = estado.resp;
  return pasos.findIndex((p) =>
    (p.tipo === "opcion" && !r[p.campo]) ||
    (p.tipo === "item" && !r.items[p.id]) ||
    (p.tipo === "enps" && r.enps[p.key] == null) ||
    (p.tipo === "valores" && r[p.campo].length !== VALORES_A_ELEGIR));
}

async function enviar() {
  const btn = document.getElementById("enviar");
  const err = document.getElementById("err");
  const falta = primerPasoIncompleto();
  if (falta >= 0) { ir(falta, -1); return; }
  btn.disabled = true; btn.textContent = "Enviando…"; err.classList.add("oculto");
  try {
    const res = await fetch("/api/responder", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo, ...estado.resp }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "No pudimos enviar tus respuestas.");
    marcarEnviada();
    renderGracias();
  } catch (e) {
    err.textContent = `${e.message} Tus respuestas siguen guardadas en este celular: intenta de nuevo.`;
    err.classList.remove("oculto");
    btn.disabled = false; btn.textContent = "Intentar de nuevo";
  }
}

function renderGracias() {
  $prog.style.width = "100%"; $atras.classList.add("oculto"); $contador.textContent = "";
  modoHero(true);
  const colores = ["#FE6106", "#FFFFFF", "#FFB27F", "#9DBCE1"];
  const confeti = Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 23) % 60}px;background:${colores[i % 4]};animation-delay:${(i % 7) * 0.08}s"></i>`).join("");
  pantalla(`
    <div class="confeti">${confeti}</div>
    <div class="portada">
      <div class="ico-grande ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h1>¡Gracias!</h1>
      <div class="regla"></div>
      <p>Tus respuestas quedaron registradas. Lo que compartiste nos ayuda a construir una mejor cultura en <b>${esc(cfg.nombre)}</b>.</p>
      <p style="opacity:.8;font-size:.95rem">Ya puedes cerrar esta ventana.</p>
    </div>`);
}

function renderMensaje(titulo, texto, extra = "") {
  $atras.classList.add("oculto"); $contador.textContent = ""; modoHero(true);
  pantalla(`<div class="portada"><div class="eyebrow">Culturómetro</div><h1>${esc(titulo)}</h1><div class="regla"></div><p>${texto}</p>${extra}</div>`);
}

async function iniciar() {
  if (!codigo) return renderMensaje("Escanea el código QR", "Para responder la encuesta, abre el enlace o escanea el código QR que te compartieron.");
  try {
    const res = await fetch(`/api/empresa?codigo=${encodeURIComponent(codigo)}`);
    const data = await res.json();
    if (!res.ok) return renderMensaje("Enlace no válido", esc(data.error || "No encontramos esta encuesta."));
    cfg = data;
  } catch {
    return renderMensaje("Sin conexión", "No pudimos cargar la encuesta. Revisa tu conexión y vuelve a intentar.");
  }
  document.title = `Culturómetro · ${cfg.nombre}`;
  $marca.innerHTML = cfg.logo ? `<img src="${cfg.logo}" alt="${esc(cfg.nombre)}">` : `<div class="nombre">${esc(cfg.nombre)}</div>`;
  if (!cfg.abierta) return renderMensaje("La encuesta está cerrada", "En este momento la encuesta no está recibiendo respuestas. Si crees que es un error, avísale a quien te compartió el enlace.");
  if (yaEnviada()) {
    renderMensaje("Ya respondiste", `Desde este celular ya se enviaron respuestas para ${esc(cfg.nombre)}. ¡Gracias por participar!`,
      `<div class="acciones"><button class="enlace" id="otra">¿Otra persona va a responder desde este celular?</button></div>`);
    document.getElementById("otra").addEventListener("click", () => { try { localStorage.removeItem(CLAVE_LOCAL + ":enviada"); } catch {} iniciar(); });
    return;
  }
  pasos = construirPasos();
  const previo = leerGuardado();
  if (previo && previo.version === cfg.version && previo.resp) estado.resp = previo.resp;
  estado.paso = 0;
  render();
}

iniciar();
