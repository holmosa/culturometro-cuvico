// Panel del Inspirador — Culturómetro CUVICO
import {
  PILARES, PATRONES, ENPS, ANTIGUEDAD, VERSION, GRUPOS_ANTIGUEDAD, EDAD, MIN_SEGMENTO, UMBRAL_PATRON, VALORES_BASE,
  textoConEmpresa, PREGUNTA_CAMBIO, zonaDe,
} from "./instrumento.js";
import { calcular, segmentar, filtrar } from "./calculos.js";
import * as G from "./graficos.js";
import { exportarExcel, exportarParaInforme, nombreArchivo } from "./exportar.js";
import { frasesResumen } from "./resumen.js";
import { calcularReferencia, MIN_ORGS, MIN_RESP_ORG } from "./referencia.js";

const $v = document.getElementById("vista");
const $modal = document.getElementById("modal");
const $modalCaja = document.getElementById("modal-caja");
const $toast = document.getElementById("toast");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = G.fmt;
const sinPunto = (t) => String(t).replace(/[.\s]+$/, "");

const S = {
  clave: sessionStorage.getItem("culturometro:clave") || "",
  org: null, resps: [], filtro: {}, pestana: "resultados", vista: "tablero", ref: null, dim: "antiguedad", busqueda: "", verTodas: false, sondeo: null,
};
const graficos = new Map(); // id -> {svg, nombre}

// ---------- utilidades ----------
async function api(ruta, { metodo = "GET", datos } = {}) {
  const res = await fetch(`/api/${ruta}`, {
    method: metodo,
    headers: { "content-type": "application/json", "x-clave": S.clave },
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && ruta !== "admin/login") { salir(); throw new Error("Tu sesión terminó. Vuelve a ingresar."); }
  if (!res.ok) throw new Error(data.error || "Algo salió mal.");
  return data;
}
function toast(msg) {
  $toast.textContent = msg; $toast.classList.remove("oculto");
  clearTimeout(toast.t); toast.t = setTimeout(() => $toast.classList.add("oculto"), 2600);
}
function modal(html) {
  $modalCaja.innerHTML = html; $modal.classList.remove("oculto");
  return $modalCaja;
}
function cerrarModal() { $modal.classList.add("oculto"); $modalCaja.innerHTML = ""; }
$modal.addEventListener("click", (e) => { if (e.target === $modal) cerrarModal(); });
function confirmar({ titulo, texto, boton = "Confirmar", peligro = false }) {
  return new Promise((ok) => {
    const c = modal(`<h3>${esc(titulo)}</h3><p>${texto}</p><div class="modal-acciones"><button class="btn sec" data-r="0">Cancelar</button><button class="btn ${peligro ? "peligro" : ""}" data-r="1">${esc(boton)}</button></div>`);
    c.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => { cerrarModal(); ok(b.dataset.r === "1"); }));
  });
}
const urlEncuesta = (codigo) => `${location.origin}/?e=${encodeURIComponent(codigo)}`;
const fecha = (iso) => (iso ? new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
function pararSondeo() { if (S.sondeo) { clearInterval(S.sondeo); S.sondeo = null; } }

function salir() {
  pararSondeo();
  S.clave = ""; sessionStorage.removeItem("culturometro:clave");
  document.getElementById("barra-acciones").classList.add("oculto");
  vistaLogin();
}
document.getElementById("btn-salir").addEventListener("click", salir);
document.getElementById("btn-clave").addEventListener("click", () => {
  const c = modal(`<h3>Cambiar la clave del panel</h3><p>La nueva clave reemplaza a la anterior para todos los Inspiradores.</p>
    <div class="campo"><label>Nueva clave</label><input type="password" id="n1" autocomplete="new-password"></div>
    <div class="campo"><label>Repite la nueva clave</label><input type="password" id="n2" autocomplete="new-password"></div>
    <div class="error" id="err"></div>
    <div class="modal-acciones"><button class="btn sec" id="cancel">Cancelar</button><button class="btn" id="ok">Guardar</button></div>`);
  c.querySelector("#cancel").onclick = cerrarModal;
  c.querySelector("#ok").onclick = async () => {
    const a = c.querySelector("#n1").value, b = c.querySelector("#n2").value;
    if (a.length < 6) return (c.querySelector("#err").textContent = "Usa al menos 6 caracteres.");
    if (a !== b) return (c.querySelector("#err").textContent = "Las claves no coinciden.");
    try { await api("admin/cambiar-clave", { metodo: "POST", datos: { nueva: a } }); S.clave = a; sessionStorage.setItem("culturometro:clave", a); cerrarModal(); toast("Clave actualizada"); }
    catch (e) { c.querySelector("#err").textContent = e.message; }
  };
});

// ---------- ingreso ----------
async function vistaLogin() {
  pararSondeo();
  let configurada = true;
  try { configurada = (await api("admin/estado")).configurada; } catch {}
  $v.innerHTML = configurada ? `
    <form class="login" id="f">
      <h1>Panel del Inspirador</h1><div class="regla"></div>
      <p>Ingresa la clave del panel para ver las organizaciones y sus resultados.</p>
      <div class="campo"><label for="clave">Clave</label><input type="password" id="clave" autocomplete="current-password" autofocus></div>
      <div class="error" id="err"></div>
      <button class="btn" style="width:100%">Ingresar</button>
    </form>` : `
    <form class="login" id="f">
      <h1>Bienvenido</h1><div class="regla"></div>
      <p>Es la primera vez que se usa este panel. Crea la clave que usarán los Inspiradores de CUVICO para ingresar.</p>
      <div class="campo"><label>Nueva clave <span class="nota">(mínimo 6 caracteres)</span></label><input type="password" id="clave" autocomplete="new-password" autofocus></div>
      <div class="campo"><label>Repite la clave</label><input type="password" id="clave2" autocomplete="new-password"></div>
      <div class="error" id="err"></div>
      <button class="btn acento" style="width:100%">Crear clave e ingresar</button>
    </form>`;
  const f = document.getElementById("f");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("err");
    const clave = document.getElementById("clave").value;
    try {
      if (!configurada) {
        if (clave !== document.getElementById("clave2").value) throw new Error("Las claves no coinciden.");
        await api("admin/crear-clave", { metodo: "POST", datos: { clave } });
      }
      S.clave = clave;
      await api("admin/login", { metodo: "POST" });
      sessionStorage.setItem("culturometro:clave", clave);
      document.getElementById("barra-acciones").classList.remove("oculto");
      vistaInicio();
    } catch (ex) { S.clave = ""; err.textContent = ex.message; }
  });
}

// ---------- organizaciones ----------
async function vistaInicio() {
  pararSondeo();
  S.org = null;
  history.replaceState(null, "", "/panel");
  $v.innerHTML = `<div class="vacio">Cargando organizaciones…</div>`;
  let lista = [];
  try { lista = await api("admin/empresas"); } catch (e) { $v.innerHTML = `<div class="vacio">${esc(e.message)}</div>`; return; }
  const hayDemo = lista.some((o) => o.demo);
  $v.innerHTML = `
    <div class="encabezado">
      <div><h1>Organizaciones</h1><p>Cada organización tiene su propio enlace, su QR y sus resultados.</p></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="ver-ref">Referencia CUVICO</button><button class="btn sec" id="demo">${hayDemo ? "Reiniciar la organización de prueba" : "Crear organización de prueba"}</button></div>
    </div>
    <div class="grilla-org">
      ${lista.map((o) => {
        const pct = o.total ? Math.min(100, Math.round((o.respuestas / o.total) * 100)) : null;
        return `<button class="tarjeta-org" data-c="${esc(o.codigo)}">
          <div><div class="cod">${esc(o.codigo)}${o.periodo ? " · " + esc(o.periodo) : ""}</div><h3>${esc(o.nombre)}${o.demo ? '<span class="etq-demo">PRUEBA</span>' : ""}</h3></div>
          <div class="fila"><div class="num">${o.respuestas}<small>${o.total ? ` de ${o.total}` : " respuestas"}</small></div><span class="estado ${o.abierta ? "abierta" : "cerrada"}">${o.abierta ? "Abierta" : "Cerrada"}</span></div>
          ${pct != null ? `<div class="barra-mini"><div style="width:${pct}%"></div></div>` : ""}
        </button>`;
      }).join("")}
      <button class="tarjeta-org tarjeta-nueva" id="nueva">+ Nueva organización</button>
    </div>`;
  $v.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => abrirOrg(b.dataset.c)));
  document.getElementById("nueva").addEventListener("click", () => vistaConfig(null));
  document.getElementById("ver-ref").addEventListener("click", vistaReferencia);
  document.getElementById("demo").addEventListener("click", async () => {
    if (hayDemo && !(await confirmar({ titulo: "Reiniciar la organización de prueba", texto: "Se borran sus respuestas y se cargan 60 respuestas simuladas nuevas. No afecta a ninguna organización real.", boton: "Reiniciar" }))) return;
    try { await api("admin/demo", { metodo: "POST" }); toast("Organización de prueba lista"); abrirOrg("DEMO"); } catch (e) { toast(e.message); }
  });
}

async function vistaReferencia() {
  pararSondeo();
  $v.innerHTML = `<div class="vacio">Calculando la Referencia CUVICO…</div>`;
  let lista;
  try { lista = await cargarReferencia(true); } catch (e) { $v.innerHTML = `<div class="vacio">${esc(e.message)}</div>`; return; }
  const r = calcularReferencia(lista);
  const pilaresRef = PILARES.filter((p) => r.pilares[p.key] != null).map((p) => ({ key: p.key, corto: p.corto, nombre: p.nombre, opcional: !!p.opcional, pct: r.pilares[p.key] }));
  const patronesRef = PATRONES.map((p) => ({ ...p, intensidad: r.patrones[p.key] ?? null, operando: (r.patrones[p.key] ?? 0) >= UMBRAL_PATRON, pctReconoce: null })).sort((a, b) => (b.intensidad ?? -1) - (a.intensidad ?? -1));
  const fila = (o) => {
    const motivo = o.version && o.version !== VERSION ? "otra versión" : o.n < MIN_RESP_ORG ? `menos de ${MIN_RESP_ORG} respuestas` : "";
    return `<tr><td><b>${esc(o.nombre)}</b><div style="color:var(--gris-texto);font-size:.82rem">${esc(o.periodo || "")}</div></td><td>${o.n}</td><td>${o.indice == null ? "—" : fmt(o.indice) + "%"}</td><td>${G.signo(o.enps.trabajo)}</td>
      <td><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-incl="${esc(o.codigo)}" ${o.enReferencia ? "checked" : ""}> ${r.orgs.some((x) => x.codigo === o.codigo) ? '<span style="color:var(--verde);font-weight:600">Incluida</span>' : `<span style="color:var(--gris-texto)">${o.enReferencia ? "No entra: " + (motivo || "no cumple") : "Excluida"}</span>`}</label></td></tr>`;
  };
  graficos.set("ref-pilares", { svg: G.graficoPilares(pilaresRef), nombre: "Referencia CUVICO - Pilares.png" });
  $v.innerHTML = `
    <button class="volver" id="volver">← Organizaciones</button>
    <div class="cab-vista"><h2>Referencia CUVICO</h2><p>Promedio de las organizaciones medidas con la misma versión del instrumento. Cada organización pesa lo mismo, sin importar cuántas personas respondieron.</p></div>
    ${comoLeer(`Entra en la referencia cada organización real (no la de prueba) con ${MIN_RESP_ORG} respuestas o más, medida con la versión actual del instrumento. Puedes excluir una organización desmarcando la casilla. En el panel de cada empresa, la comparación aparece desde ${MIN_ORGS} organizaciones y nunca muestra nombres.`)}
    ${r.n < MIN_ORGS ? `<div class="aviso"><b>Referencia preliminar:</b> hay ${r.n} ${r.n === 1 ? "organización" : "organizaciones"}. La comparación se mostrará en el panel y en los reportes de cada empresa cuando haya al menos ${MIN_ORGS}.</div>` : ""}
    <div class="kpis-ref">
      <div class="kpi acento"><div class="et">Organizaciones</div><div class="val">${r.n}</div><div class="sub">incluidas en la referencia</div></div>
      <div class="kpi"><div class="et">Personas</div><div class="val">${r.personas}</div><div class="sub">respuestas en total</div></div>
      <div class="kpi"><div class="et">Índice promedio</div><div class="val">${fmt(r.indice)}%</div><div class="sub">${esc(zonaDe(r.indice)?.nombre || "—")}</div></div>
      <div class="kpi"><div class="et">eNPS promedio</div><div class="val">${G.signo(r.enps.trabajo)}</div><div class="sub">lugar de trabajo</div></div>
    </div>
    ${r.n ? `<div class="dos">${tarjetaGrafico("ref-pilares", "Pilares: promedio de las organizaciones", "", G.graficoPilares(pilaresRef), "Referencia CUVICO - Pilares.png")}${tarjetaGrafico("ref-culturas", "Las culturas que nos habitan: promedio", "", G.graficoPatrones(patronesRef), "Referencia CUVICO - Culturas.png")}</div>` : ""}
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Organizaciones</h3><p>Marca o desmarca para incluirlas en la referencia.</p></div></div>
      ${lista.length ? `<table class="lista"><thead><tr><th>Organización</th><th>Respuestas</th><th>Índice</th><th>eNPS</th><th>Referencia</th></tr></thead><tbody>${lista.map(fila).join("")}</tbody></table>` : `<p style="color:var(--gris-texto)">Todavía no hay organizaciones reales.</p>`}
    </div>`;
  document.getElementById("volver").onclick = vistaInicio;
  $v.querySelectorAll("[data-png]").forEach((b) => b.addEventListener("click", async () => { const g = graficos.get(b.dataset.png); await G.descargarPNG(g.svg, g.nombre); }));
  $v.querySelectorAll("[data-incl]").forEach((cb) => cb.addEventListener("change", async () => {
    try { await api("admin/referencia-incluir", { metodo: "POST", datos: { codigo: cb.dataset.incl, incluir: cb.checked } }); toast(cb.checked ? "Organización incluida" : "Organización excluida"); vistaReferencia(); }
    catch (e) { toast(e.message); cb.checked = !cb.checked; }
  }));
}

async function abrirOrg(codigo, pestana = "resultados") {
  pararSondeo();
  $v.innerHTML = `<div class="vacio">Cargando…</div>`;
  try {
    const [cfg, resps] = await Promise.all([api(`admin/empresa?codigo=${encodeURIComponent(codigo)}`), api(`admin/respuestas?codigo=${encodeURIComponent(codigo)}`)]);
    S.org = cfg; S.resps = resps; S.filtro = {}; S.pestana = pestana; S.vista = "tablero"; S.verTodas = false; S.busqueda = "";
    history.replaceState(null, "", `/panel?org=${encodeURIComponent(codigo)}`);
    vistaOrg();
  } catch (e) { toast(e.message); vistaInicio(); }
}

function vistaOrg() {
  const o = S.org;
  $v.innerHTML = `
    <button class="volver" id="volver">← Organizaciones</button>
    <div class="cab-org">
      <div class="cab-org-izq">
        ${o.logo ? `<img class="logo-cli" src="${o.logo}" alt="">` : ""}
        <div>
          <h1>${esc(o.nombre)}${o.demo ? '<span class="etq-demo">PRUEBA</span>' : ""}</h1>
          <div class="meta"><span>Código <b>${esc(o.codigo)}</b></span>${o.periodo ? `<span>${esc(o.periodo)}</span>` : ""}<span>${S.resps.length} respuestas${o.total ? ` de ${o.total}` : ""}</span>${o.proposito ? "<span>Con bloque de Propósito</span>" : ""}</div>
        </div>
      </div>
      <div class="interruptor">
        <span class="estado ${o.abierta ? "abierta" : "cerrada"}">${o.abierta ? "Encuesta abierta" : "Encuesta cerrada"}</span>
        <button class="btn ${o.abierta ? "sec" : "acento"}" id="abrir">${o.abierta ? "Cerrar encuesta" : "Abrir encuesta"}</button>
      </div>
    </div>
    <nav class="pestanas">
      ${[["resultados", "Resultados"], ["participacion", "Participación y QR"], ["respuestas", "Respuestas"], ["config", "Configuración"]]
        .map(([k, l]) => `<button data-p="${k}" class="${S.pestana === k ? "act" : ""}">${l}</button>`).join("")}
    </nav>
    <div id="contenido"></div>`;
  document.getElementById("volver").onclick = vistaInicio;
  document.getElementById("abrir").onclick = async () => {
    const abrir = !o.abierta;
    if (!abrir && !(await confirmar({ titulo: "Cerrar la encuesta", texto: "Quienes tengan la encuesta abierta ya no podrán enviar sus respuestas. Puedes volver a abrirla cuando quieras.", boton: "Cerrar encuesta" }))) return;
    try { await api("admin/abrir", { metodo: "POST", datos: { codigo: o.codigo, abierta: abrir } }); o.abierta = abrir; toast(abrir ? "Encuesta abierta" : "Encuesta cerrada"); vistaOrg(); } catch (e) { toast(e.message); }
  };
  $v.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { S.pestana = b.dataset.p; vistaOrg(); }));
  pararSondeo();
  const c = document.getElementById("contenido");
  if (S.pestana === "resultados") pestanaResultados(c);
  else if (S.pestana === "participacion") pestanaParticipacion(c);
  else if (S.pestana === "respuestas") pestanaRespuestas(c);
  else vistaConfig(S.org, c);
}

// ---------- resultados ----------
function tarjetaGrafico(id, titulo, sub, svg, nombre, extraCab = "", pie = "") {
  graficos.set(id, { svg, nombre });
  return `<div class="tarjeta">
    <div class="tarjeta-cab"><div><h3>${esc(titulo)}</h3>${sub ? `<p>${sub}</p>` : ""}</div><div style="display:flex;gap:10px;align-items:center">${extraCab}<button class="btn-png" data-png="${id}">Descargar PNG</button></div></div>
    <div class="grafico">${svg}</div>${pie}</div>`;
}
function textoFiltro() {
  const f = S.filtro, p = [];
  if (f.area) p.push(`Área: ${f.area}`);
  if (f.antig) p.push(`Antigüedad: ${GRUPOS_ANTIGUEDAD.find((g) => g.key === f.antig)?.label}`);
  if (f.edad) p.push(`Edad: ${EDAD.find((e) => e.key === f.edad)?.label}`);
  return p.join(" · ");
}

const VISTAS = [
  ["tablero", "Tablero"], ["recomendacion", "Recomendación"], ["pilares", "Pilares"], ["senales", "Señales"],
  ["items", "Ítems"], ["patrones", "Culturas que nos habitan"], ["valores", "Valores"], ["voces", "Una cosa a cambiar"],
];
let logoCuvico = null;

function pestanaResultados(c) {
  const o = S.org;
  S.vista = S.vista || "tablero";
  const sub = filtrar(S.resps, S.filtro);
  const filtrado = !!textoFiltro();
  const opt = (lista, sel) => lista.map((x) => `<option value="${esc(x.key)}" ${sel === x.key ? "selected" : ""}>${esc(x.label)}</option>`).join("");
  let html = `
    <div class="filtros">
      <div class="campo"><label>Área</label><select id="f-area"><option value="">Todas</option>${opt(o.areas.map((a) => ({ key: a, label: a })), S.filtro.area)}</select></div>
      <div class="campo"><label>Antigüedad</label><select id="f-antig"><option value="">Todas</option>${opt(GRUPOS_ANTIGUEDAD, S.filtro.antig)}</select></div>
      <div class="campo"><label>Edad</label><select id="f-edad"><option value="">Todas</option>${opt(EDAD, S.filtro.edad)}</select></div>
      <div class="export"><button class="btn acento chico" id="x-pdf">Descargar reporte PDF</button><button class="btn sec chico" id="x-excel">Descargar Excel</button><button class="btn chico" id="x-informe" title="Archivo con todos los resultados calculados, para preparar el informe con Claude">Exportar para informe</button></div>
      <div class="n-filtro"><b>${sub.length}</b>${filtrado ? "respuestas con este filtro" : "respuestas en total"}</div>
    </div>`;
  if (!S.resps.length) {
    c.innerHTML = html + `<div class="vacio"><h3>Todavía no hay respuestas</h3><p>Abre la encuesta y comparte el QR desde la pestaña <b>Participación y QR</b>.</p></div>`;
    return enlazarFiltros(c, sub);
  }
  if (sub.length < MIN_SEGMENTO) {
    c.innerHTML = html + `<div class="aviso"><b>Para cuidar el anonimato</b>, los resultados se muestran solo cuando hay ${MIN_SEGMENTO} respuestas o más. Este filtro tiene ${sub.length}.</div>`;
    return enlazarFiltros(c, sub);
  }
  const R = calcular(sub, o);
  R.filtro = textoFiltro();
  const sufijo = filtrado ? ` (${textoFiltro()})` : "";
  const nombre = (x) => nombreArchivo(o, x + sufijo, "png");
  const iv = VISTAS.findIndex(([k]) => k === S.vista);
  html += `<nav class="subnav">${VISTAS.map(([k, l], i) => `<button data-vista="${k}" class="${S.vista === k ? "act" : ""}">${i === 0 ? "★ " : ""}${l}</button>`).join("")}</nav>`;
  html += `<div class="vista-res">${vistaResultado(S.vista, R, sub, nombre)}</div>`;
  const sig = VISTAS[iv + 1], ant = VISTAS[iv - 1];
  html += `<div class="pasador">${ant ? `<button class="btn sec" data-vista="${ant[0]}">← ${ant[1]}</button>` : "<span></span>"}${sig ? `<button class="btn" data-vista="${sig[0]}">${sig[1]} →</button>` : ""}</div>`;
  c.innerHTML = html;
  enlazarFiltros(c, sub);
  c.querySelectorAll("[data-vista]").forEach((b) => b.addEventListener("click", () => { S.vista = b.dataset.vista; pestanaResultados(c); c.querySelector(".subnav").scrollIntoView({ block: "start", behavior: "instant" }); window.scrollBy(0, -150); }));
  c.querySelectorAll("[data-png]").forEach((b) => b.addEventListener("click", async () => {
    const g = graficos.get(b.dataset.png);
    const txt0 = b.textContent;
    b.disabled = true; b.textContent = "Generando…";
    try { await G.descargarPNG(g.svg, g.nombre, g.escala || 2); } catch (err) { toast("No se pudo generar la imagen"); console.error(err); }
    b.disabled = false; b.textContent = txt0;
  }));
  c.querySelectorAll("[data-dim]").forEach((b) => b.addEventListener("click", () => { S.dim = b.dataset.dim; const y = window.scrollY; pestanaResultados(c); window.scrollTo(0, y); }));
  c.querySelector("#ver-todas")?.addEventListener("click", () => { S.verTodas = true; const y = window.scrollY; pestanaResultados(c); window.scrollTo(0, y); });
  const bus = c.querySelector("#buscar");
  bus?.addEventListener("input", () => {
    S.busqueda = bus.value;
    clearTimeout(bus.t);
    bus.t = setTimeout(() => { const y = window.scrollY; pestanaResultados(c); window.scrollTo(0, y); const nb = c.querySelector("#buscar"); nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); }, 250);
  });
  if (S.vista === "tablero" && !logoCuvico) G.aDataURL("/img/cuvico-horizontal-negativo-simbolo-naranja.png").then((d) => { logoCuvico = d; if (S.vista === "tablero" && S.pestana === "resultados") pestanaResultados(c); });
}

function vistaResultado(v, R, sub, nombre) {
  const o = S.org;
  const e = R.enps;
  if (v === "tablero") {
    const svg = G.graficoTablero(R, o, segmentar(sub, o, "antiguedad"), { cliente: o.logo, cuvico: logoCuvico });
    graficos.set("tablero", { svg, nombre: nombre("Tablero"), escala: 1.5 });
    return `<div class="tablero-caja"><div class="tablero-cab"><div><h2>Tablero de resultados</h2><p>Lo más importante en una sola vista. Se descarga en formato 16:9, listo para una diapositiva.</p></div><button class="btn acento" data-png="tablero">Descargar tablero (PNG)</button></div>` +
      comoLeer(`<b>Índice general:</b> promedio de acuerdo (1 a 7) llevado a %. Fortaleza desde 85%, zona media de 58% a 84,9%, riesgo por debajo de 58%. Propósito (*) se muestra aparte y no entra en el índice. <b>Culturas que nos habitan:</b> desde 50, su sombra puede estar operando.`) +
      `<div class="grafico tablero">${svg}</div>${resumenTablero(R, sub)}</div>`;
  }
  if (v === "recomendacion") {
    const svgE = G.graficoENPSCompleto(R, o);
    graficos.set("enps-completo", { svg: svgE, nombre: nombre("Recomendación eNPS"), escala: 1.5 });
    return `<div class="tablero-caja" style="margin-bottom:16px"><div class="tablero-cab"><div><h2>Recomendación (eNPS)</h2><p>Las dos preguntas de recomendación en una sola vista 16:9, lista para una diapositiva.</p></div><button class="btn acento" data-png="enps-completo">Descargar (PNG)</button></div><div class="grafico tablero">${svgE}</div></div>` +
      comoLeer(`eNPS = % de promotores (9 y 10) − % de detractores (0 a 6). Va de −100 a +100: positivo significa que hay más promotores que detractores.`) +
      cabVista("Distribución de las respuestas", "Cómo se repartieron las notas de 0 a 10 en cada pregunta.") +
      tarjetaGrafico("enps-t", "Recomendación como lugar de trabajo", "", G.graficoENPS(e.trabajo, textoConEmpresa(ENPS[0].texto, o.nombre)), nombre("eNPS lugar de trabajo")) +
      tarjetaGrafico("enps-s", "Recomendación de productos, servicios y soluciones", "", G.graficoDistribucion(e.soluciones, textoConEmpresa(ENPS[1].texto, o.nombre)), nombre("Recomendación de soluciones"));
  }
  if (v === "pilares") {
    const nucleo = R.pilares.filter((p) => !p.opcional);
    const zIdx = zonaDe(R.indice);
    const enFort = nucleo.filter((p) => p.zona === "fortaleza").length, enMedia = nucleo.filter((p) => p.zona === "media").length, enRiesgo = nucleo.filter((p) => p.zona === "riesgo").length;
    const tiles = R.pilares.map((p) => `<div class="tile z-${p.zona}"><div class="tile-et">${esc(p.corto)}${p.opcional ? " *" : ""}</div><div class="tile-val">${fmt(p.pct)}<small>%</small></div><div class="tile-sub">${esc(zonaDe(p.pct)?.nombre || "")} · ${fmt(p.pctFav, 0)}% favorables</div><div class="tile-barra"><div style="width:${p.pct}%"></div></div></div>`).join("");
    return cabVista("Los pilares", `Índice general <b>${fmt(R.indice)}%</b> (${(zIdx?.nombre || "").toLowerCase()}): ${enFort} ${enFort === 1 ? "pilar" : "pilares"} en fortaleza, ${enMedia} en zona media y ${enRiesgo} en riesgo.`) +
      comoLeer(`Cada pilar es el promedio de sus afirmaciones (1 a 7) llevado a %. Fortaleza desde 85%, zona media de 58% a 84,9%, riesgo por debajo de 58% (debajo del punto neutro).`) +
      `<div class="tiles">${tiles}</div>` +
      tarjetaGrafico("pilares", "Resultado por pilar", "Promedio de 1 a 7 llevado a porcentaje, con sus zonas", G.graficoPilares(R.pilares), nombre("Pilares"), "",
        `<div class="lectura">Ítem más alto: <b>${fmt(R.itemMasAlto.sobre10)}</b>, «${esc(sinPunto(textoConEmpresa(R.itemMasAlto.texto, o.nombre)))}». Ítem más bajo: <b>${fmt(R.itemMasBajo.sobre10)}</b>, «${esc(sinPunto(textoConEmpresa(R.itemMasBajo.texto, o.nombre)))}».</div>`) +
      bloqueReferencia() +
      tarjetaGrafico("favorables-pilares", "Cómo se repartieron las respuestas", "Apoyo para explicar cada resultado: favorables (5 a 7), neutras (4) y desfavorables (1 a 3)", G.graficoFavorablesPilares(R.pilares), nombre("Reparto de respuestas por pilar"));
  }
  if (v === "senales") {
    const segs = segmentar(sub, o, S.dim);
    const visibles = segs.filter((g) => g.visible);
    const ordenado = S.dim !== "area";
    const promN = (g) => { const nn = g.res.pilares.filter((p) => !p.opcional && p.pct != null); return nn.reduce((a, b) => a + b.pct, 0) / nn.length; };
    let lecturaSen = "";
    if (visibles.length >= 2) {
      const partes = [];
      if (ordenado) {
        const a0 = visibles[0], a1 = visibles[visibles.length - 1];
        const difs = R.pilares.filter((p) => p.pct != null).map((p) => ({ p, d: (a1.res.pilares.find((q) => q.key === p.key)?.pct ?? 0) - (a0.res.pilares.find((q) => q.key === p.key)?.pct ?? 0) }));
        const bajan = difs.filter((x) => x.d <= -3), suben = difs.filter((x) => x.d >= 3);
        const mayor = [...difs].sort((a, b) => a.d - b.d)[0];
        if (bajan.length === difs.length) partes.push(`Todos los pilares bajan de <b>${esc(a0.label.toLowerCase())}</b> a <b>${esc(a1.label.toLowerCase())}</b>: entre ${fmt(Math.abs(Math.max(...difs.map((x) => x.d))))} y ${fmt(Math.abs(Math.min(...difs.map((x) => x.d))))} puntos.`);
        else if (suben.length === difs.length) partes.push(`Todos los pilares suben de <b>${esc(a0.label.toLowerCase())}</b> a <b>${esc(a1.label.toLowerCase())}</b>.`);
        else partes.push(`De <b>${esc(a0.label.toLowerCase())}</b> a <b>${esc(a1.label.toLowerCase())}</b>, ${bajan.length} ${bajan.length === 1 ? "pilar baja" : "pilares bajan"} 3 puntos o más y ${suben.length} ${suben.length === 1 ? "sube" : "suben"}.`);
        if (mayor && mayor.d <= -3) partes.push(`La mayor caída está en <b>${esc(mayor.p.corto)}</b> (${fmt(mayor.d)} puntos).`);
      } else {
        const orden = [...visibles].sort((a, b) => promN(b) - promN(a));
        partes.push(`Promedio más alto: <b>${esc(orden[0].label)}</b> (${fmt(promN(orden[0]))}%). Más bajo: <b>${esc(orden[orden.length - 1].label)}</b> (${fmt(promN(orden[orden.length - 1]))}%), ${fmt(promN(orden[0]) - promN(orden[orden.length - 1]))} puntos de diferencia.`);
      }
      const riesgo = [];
      visibles.forEach((g) => g.res.pilares.forEach((p) => { if (p.pct != null && p.pct < 58) riesgo.push(`${p.corto} en ${g.label.toLowerCase()} (${fmt(p.pct)}%)`); }));
      if (riesgo.length) partes.push(`Entra en zona de riesgo: ${riesgo.map(esc).join(", ")}.`);
      const chicos = visibles.filter((g) => g.n < 10);
      if (chicos.length) partes.push(`<span style="color:#B34400">⚠ ${chicos.map((g) => `«${esc(g.label)}» tiene ${g.n} personas`).join(" y ")}: con grupos chicos, una o dos respuestas mueven mucho el resultado.</span>`);
      lecturaSen = `<div class="lectura">${partes.join(" ")}</div>`;
    }
    const ocultos = segs.filter((g) => !g.visible && g.n > 0).length;
    const nomDim = S.dim === "area" ? "área" : S.dim === "edad" ? "edad" : "antigüedad";
    const selector = `<div class="selector-dim">${[["antiguedad", "Antigüedad"], ["area", "Área"], ["edad", "Edad"]].map(([k, l]) => `<button data-dim="${k}" class="${S.dim === k ? "act" : ""}">${l}</button>`).join("")}</div>`;
    return cabVista("Señales para anticiparse", "Si un grupo vive la cultura muy distinto al resto, ahí conviene mirar primero.") +
      comoLeer(ordenado
        ? `Si las líneas bajan, la percepción empeora a medida que aumenta la ${nomDim}; en naranja, el pilar que más cae. En las celdas: <b>naranja</b> = por debajo del promedio de la organización, <b>azul</b> = por encima.`
        : `Cada celda compara al área con el promedio de la organización: <b>naranja</b> = por debajo, <b>azul</b> = por encima. Más intenso, mayor diferencia.`) +
      (ordenado ? tarjetaGrafico("senales-lineas", `Cómo cambia cada pilar según la ${nomDim}`, "", G.graficoSenalesLineas(segs, R.pilares), nombre(`Señales en líneas por ${nomDim}`), selector, lecturaSen) : "") +
      tarjetaGrafico("senales", `Cada grupo frente al promedio de la organización`, ocultos ? `Los grupos con menos de ${MIN_SEGMENTO} respuestas no se muestran, para cuidar el anonimato.` : "",
        G.graficoSenales(segs, R.pilares), nombre(`Señales por ${nomDim}`), ordenado ? "" : selector, ordenado ? "" : lecturaSen);
  }
  if (v === "items") {
    const nombresPatron = Object.fromEntries(PATRONES.map((p) => [p.key, p.nombre]));
    return cabVista("Detalle por pilar", "Promedio de cada afirmación, sobre 10.") +
      comoLeer(`Barras con color de zona: promedio sobre 10. Barras naranjas: afirmaciones de las culturas que nos habitan, con el % de personas que reconoce esa situación (marcó 5, 6 o 7).`) +
      R.pilares.map((p) => {
        const its = R.items.filter((i) => i.pilar === p.key).map((i) => ({ ...i, texto: textoConEmpresa(i.texto, o.nombre) }));
        return tarjetaGrafico(`items-${p.key}`, `${p.nombre}: ${fmt(p.sobre10)}/10`, `${fmt(p.pct)}% · ${zonaDe(p.pct)?.nombre || ""}${p.opcional ? " · bloque complementario" : ""}`, G.graficoItems(its, nombresPatron), nombre(`Detalle ${p.corto}`));
      }).join("");
  }
  if (v === "patrones") {
    const cards = R.patrones.map((p) => `<div class="patron ${p.operando ? "on" : ""}"><div class="patron-cab"><b>${esc(p.nombre)}</b><span class="patron-num">${fmt(p.intensidad, 0)}</span></div><div class="patron-frase">"${esc(p.frase)}"</div><div class="patron-ls"><div><span class="et-s">Sombra</span>${esc(p.sombra)}</div><div><span class="et-l">Luz</span>${esc(p.luz)}</div></div></div>`).join("");
    return cabVista("Las culturas que nos habitan", `Toda cultura tiene luz y sombra. Estas seis suelen desgastar cuando operan con volumen alto. Desde ${UMBRAL_PATRON}, su sombra puede estar operando: tómalo como una señal para conversar en los cafés, no como un diagnóstico cerrado.`) +
      comoLeer(`Intensidad de 0 a 100: desde 50, la sombra puede estar operando. Cada cultura se mide con una sola afirmación: es una señal para conversar en los cafés, no un diagnóstico.`) +
      tarjetaGrafico("patrones", "Intensidad de cada cultura", "", G.graficoPatrones(R.patrones), nombre("Las culturas que nos habitan")) + `<div class="patrones">${cards}</div>`;
  }
  if (v === "valores") {
    return cabVista("Cultura actual y deseada", "Los valores que hoy se viven y los que la gente siente que hacen falta.") +
      comoLeer(`Cada persona eligió 3 valores de cada lista; el % indica cuántas personas eligieron cada uno. Con círculo naranja: está entre los 6 primeros de las dos listas.`) +
      `<div class="dos">${tarjetaGrafico("vividos", "Valores que se viven", R.valores.vividos[0] ? `<b>${esc(R.valores.vividos[0].label)}</b> es el más mencionado: ${fmt(R.valores.vividos[0].pct, 0)}% de las personas` : "", G.graficoValores(R.valores.vividos, G.C.azul, R.n), nombre("Valores que se viven"))}
      ${tarjetaGrafico("faltantes", "Valores que hacen falta", R.valores.faltantes[0] ? `<b>${esc(R.valores.faltantes[0].label)}</b> es el más pedido: ${fmt(R.valores.faltantes[0].pct, 0)}% de las personas` : "", G.graficoValores(R.valores.faltantes, G.C.naranja, R.n), nombre("Valores que hacen falta"))}</div>`;
  }
  // voces
  const q = S.busqueda.trim().toLowerCase();
  const todas = R.cambios.filter((x) => !q || x.texto.toLowerCase().includes(q));
  const voces = S.verTodas || q ? todas : todas.slice(0, 12);
  const nArea = (a) => sub.filter((r) => r.area === a).length;
  return cabVista("Si pudieras cambiar una cosa", `${R.cambios.length} de ${R.n} personas respondieron. Para cuidar el anonimato, el área solo se muestra cuando tiene ${MIN_SEGMENTO} respuestas o más.`) +
    `<div class="tarjeta"><div class="tarjeta-cab"><div><h3>${esc(PREGUNTA_CAMBIO)}</h3><p>Al preparar el informe, Claude agrupa estas respuestas por tema.</p></div><input class="buscador" id="buscar" placeholder="Buscar una palabra…" value="${esc(S.busqueda)}"></div>
    <div class="voces">${voces.map((x) => `<div class="voz">${esc(x.texto)}${nArea(x.area) >= MIN_SEGMENTO ? `<div class="tags">${esc(x.area)}</div>` : ""}</div>`).join("") || `<p style="color:var(--gris-texto)">Sin respuestas${q ? " con esa palabra" : ""}.</p>`}</div>
    ${voces.length < todas.length ? `<div style="text-align:center;margin-top:16px"><button class="btn sec" id="ver-todas">Ver las ${todas.length} respuestas</button></div>` : ""}</div>`;
}
function resumenTablero(R, sub) {
  const html = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const frases = frasesResumen(R, segmentar(sub, S.org, "antiguedad"));
  return `<div class="resumen"><div class="resumen-t">Lo que muestran los datos</div><ul>${frases.map((f) => `<li>${html(f)}</li>`).join("")}</ul><div class="resumen-n">Solo hechos, calculados automáticamente. La interpretación queda para el Inspirador.</div></div>`;
}
async function cargarReferencia(forzar = false) {
  if (!S.ref || forzar) S.ref = await api("admin/referencia");
  return S.ref;
}
function bloqueReferencia() {
  if (!S.ref) {
    cargarReferencia().then(() => { if (S.pestana === "resultados" && S.vista === "pilares") pestanaResultados(document.getElementById("contenido")); }).catch(() => {});
    return `<div class="tarjeta" id="ref-cargando" style="color:var(--gris-texto)">Cargando la Referencia CUVICO…</div>`;
  }
  const r = calcularReferencia(S.ref, S.org.codigo);
  if (r.n < MIN_ORGS) return `<div class="aviso">La comparación con la <b>Referencia CUVICO</b> aparece cuando hay al menos ${MIN_ORGS} otras organizaciones con ${MIN_RESP_ORG} respuestas o más y la misma versión del instrumento. Hoy hay ${r.n}.</div>`;
  const svgR = G.graficoReferencia(calcular(filtrar(S.resps, S.filtro), S.org).pilares, r);
  return tarjetaGrafico("referencia", "Frente a la Referencia CUVICO", `Promedio de ${r.n} organizaciones (${r.personas} personas). Cada organización pesa lo mismo; no se muestran nombres.`, svgR, nombreArchivo(S.org, "Frente a la Referencia CUVICO", "png"));
}
function comoLeer(html) {
  return `<details class="como-leer" open><summary>Cómo leerlo</summary><div>${html}</div></details>`;
}
function cabVista(titulo, texto) {
  return `<div class="cab-vista"><h2>${esc(titulo)}</h2><p>${texto}</p></div>`;
}
function enlazarFiltros(c, sub) {
  const set = (k, id) => c.querySelector(id).addEventListener("change", (ev) => { S.filtro[k] = ev.target.value || undefined; pestanaResultados(c); });
  set("area", "#f-area"); set("antig", "#f-antig"); set("edad", "#f-edad");
  c.querySelector("#x-pdf").onclick = async (ev) => {
    if (sub.length < MIN_SEGMENTO) return toast(`Se necesitan al menos ${MIN_SEGMENTO} respuestas`);
    const b = ev.currentTarget; const t0 = b.textContent; b.disabled = true;
    try {
      const ref = await cargarReferencia();
      const r = calcularReferencia(ref, S.org.codigo);
      const n = await (await import("./reporte.js")).generarReporte(S.org, sub, { filtro: textoFiltro(), referencia: r.n >= MIN_ORGS ? r : null, alAvanzar: (i, t) => (b.textContent = `Generando ${i} de ${t}…`) });
      toast(`Reporte descargado (${n} páginas)`);
    } catch (e) { console.error(e); toast("No se pudo generar el reporte"); }
    b.disabled = false; b.textContent = t0;
  };
  c.querySelector("#x-excel").onclick = () => { if (!sub.length) return toast("Todavía no hay respuestas"); exportarExcel(S.org, sub, textoFiltro()); };
  c.querySelector("#x-informe").onclick = () => { if (!S.resps.length) return toast("Todavía no hay respuestas"); exportarParaInforme(S.org, S.resps); toast("Archivo para el informe descargado (toda la organización)"); };
}

// ---------- participación y QR ----------
function qrSVG(texto) {
  const qr = window.qrcode(0, "M"); qr.addData(texto); qr.make();
  const n = qr.getModuleCount(), m = 4, t = n + m * 2;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#08509F"/></svg>`, qr, n };
}
async function descargarQR(o) {
  const url = urlEncuesta(o.codigo);
  const { qr, n } = qrSVG(url);
  const W = 1200, H = 1500, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  await document.fonts.load("700 40px Rubik"); await document.fonts.load("400 20px Rubik");
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#08509F"; x.fillRect(0, 0, W, 16);
  x.textAlign = "center";
  x.fillStyle = "#FE6106"; x.font = "600 34px Rubik"; x.fillText("CULTURÓMETRO", W / 2, 120);
  x.fillStyle = "#08509F"; x.font = "900 64px Rubik"; x.fillText(o.nombre.length > 28 ? o.nombre.slice(0, 27) + "…" : o.nombre, W / 2, 200);
  const lado = 860, x0 = (W - lado) / 2, y0 = 270, cel = lado / n;
  x.fillStyle = "#08509F";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect(Math.floor(x0 + c * cel), Math.floor(y0 + r * cel), Math.ceil(cel), Math.ceil(cel));
  x.fillStyle = "#262626"; x.font = "500 40px Rubik"; x.fillText("Escanea con la cámara de tu celular", W / 2, y0 + lado + 90);
  x.fillStyle = "#5B6672"; x.font = "400 30px Rubik"; x.fillText(url.replace(/^https?:\/\//, ""), W / 2, y0 + lado + 145);
  const logo = new Image(); logo.src = "/img/cuvico-horizontal-color.png";
  await new Promise((r) => { logo.onload = r; logo.onerror = r; });
  if (logo.naturalWidth) { const lw = 330, lh = lw * logo.naturalHeight / logo.naturalWidth; x.drawImage(logo, (W - lw) / 2, H - 120, lw, lh); }
  const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = nombreArchivo(o, "QR", "png"); a.click();
}

function pestanaParticipacion(c) {
  const o = S.org;
  const url = urlEncuesta(o.codigo);
  const pintar = () => {
    const R = calcular(S.resps, o);
    const pct = o.total ? Math.min(100, (S.resps.length / o.total) * 100) : null;
    const ultima = S.resps[S.resps.length - 1];
    c.innerHTML = `
      <div class="tarjeta"><div class="qr-caja">
        <div class="qr-img">${qrSVG(url).svg}</div>
        <div>
          <h3 style="font-size:1.35rem">Enlace de la encuesta</h3>
          <p style="color:var(--gris-texto);margin:6px 0 0">Comparte el QR en la sesión de lanzamiento o envía el enlace por los canales internos.</p>
          <div class="enlace-caja"><input readonly value="${esc(url)}" id="url"><button class="btn sec" id="copiar">Copiar</button></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="dqr">Descargar QR para proyectar</button><a class="btn sec" href="${esc(url)}" target="_blank" rel="noopener">Ver la encuesta</a></div>
          ${o.abierta ? "" : `<div class="aviso" style="margin-top:18px;margin-bottom:0">La encuesta está <b>cerrada</b>: quien escanee el QR verá un aviso. Ábrela con el botón de arriba cuando quieras empezar.</div>`}
        </div>
      </div></div>
      <div class="dos">
        <div class="tarjeta">
          <div class="tarjeta-cab"><div><h3>Respuestas recibidas</h3></div>${o.abierta ? '<span class="vivo">Se actualiza cada 30 segundos</span>' : ""}</div>
          <div class="contador-vivo"><span class="grande">${S.resps.length}</span>${o.total ? `<span class="de">de ${o.total} integrantes</span>` : ""}</div>
          ${pct != null ? `<div class="barra-part"><div style="width:${pct}%"></div></div><div style="color:var(--gris-texto)">${fmt(pct)}% de participación</div>` : ""}
          ${ultima ? `<p style="color:var(--gris-texto);font-size:.9rem;margin-top:14px">Última respuesta: ${fecha(ultima.t)}</p>` : ""}
          <button class="btn sec chico" id="refrescar" style="margin-top:8px">Actualizar ahora</button>
        </div>
        <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Por área</h3><p>Útil para motivar a las áreas con menos respuestas.</p></div></div>
          <div class="grafico">${G.graficoConteo(R.demografia.area, G.C.azul, true)}</div></div>
      </div>
      <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Por antigüedad</h3></div></div><div class="grafico">${G.graficoConteo(R.demografia.antiguedad, G.C.naranja)}</div></div>`;
    c.querySelector("#copiar").onclick = async () => { try { await navigator.clipboard.writeText(url); toast("Enlace copiado"); } catch { c.querySelector("#url").select(); } };
    c.querySelector("#dqr").onclick = () => descargarQR(o);
    c.querySelector("#refrescar").onclick = refrescar;
  };
  const refrescar = async () => {
    try { S.resps = await api(`admin/respuestas?codigo=${encodeURIComponent(o.codigo)}`); if (S.pestana === "participacion") pintar(); } catch {}
  };
  pintar();
  if (o.abierta) S.sondeo = setInterval(() => { if (!document.hidden) refrescar(); }, 30000);
}

// ---------- respuestas ----------
function pestanaRespuestas(c) {
  const o = S.org;
  const etAnt = (k) => ANTIGUEDAD.find((a) => a.key === k)?.label || "";
  const etEdad = (k) => EDAD.find((a) => a.key === k)?.label || "";
  const lista = [...S.resps].reverse();
  c.innerHTML = !lista.length ? `<div class="vacio"><h3>Todavía no hay respuestas</h3></div>` : `
    <p style="color:var(--gris-texto);margin-top:0">Si una respuesta es de prueba o está duplicada, puedes borrarla. Los resultados se recalculan al instante.</p>
    <table class="lista"><thead><tr><th>Fecha</th><th>Área</th><th>Antigüedad</th><th>Edad</th><th>eNPS</th><th>Una cosa a cambiar</th><th></th></tr></thead>
    <tbody>${lista.map((r) => `<tr><td>${fecha(r.t)}</td><td>${esc(r.area)}</td><td>${esc(etAnt(r.antig))}</td><td>${esc(etEdad(r.edad))}</td><td>${r.enps?.trabajo ?? ""}</td><td class="corto">${esc((r.cambio || "").slice(0, 140))}${(r.cambio || "").length > 140 ? "…" : ""}</td><td><button class="btn peligro chico" data-borrar="${esc(r.id)}">Borrar</button></td></tr>`).join("")}</tbody></table>`;
  c.querySelectorAll("[data-borrar]").forEach((b) => b.addEventListener("click", async () => {
    if (!(await confirmar({ titulo: "Borrar esta respuesta", texto: "La respuesta se elimina de forma definitiva y deja de contar en los resultados.", boton: "Borrar", peligro: true }))) return;
    try {
      await api("admin/borrar-respuesta", { metodo: "POST", datos: { codigo: o.codigo, id: b.dataset.borrar } });
      S.resps = S.resps.filter((r) => r.id !== b.dataset.borrar);
      toast("Respuesta borrada"); vistaOrg();
    } catch (e) { toast(e.message); }
  }));
}

// ---------- configuración ----------
async function leerLogo(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; });
  const max = 480, r = Math.min(1, max / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/png");
}

function vistaConfig(o, contenedor) {
  pararSondeo();
  const nueva = !o;
  const conResp = !nueva && S.resps.length > 0;
  const destino = contenedor || $v;
  let logo = o?.logo || null;
  destino.innerHTML = `
    ${nueva ? `<button class="volver" id="volver">← Organizaciones</button><div class="encabezado"><div><h1>Nueva organización</h1><p>Después podrás cambiar estos datos desde la pestaña Configuración.</p></div></div>` : ""}
    <form class="tarjeta" id="form">
      <div class="form-grid">
        <div class="campo"><label>Nombre de la organización</label><input id="nombre" required maxlength="80" value="${esc(o?.nombre || "")}" placeholder="Ej.: Madelo"></div>
        <div class="campo"><label>Código del enlace <span class="nota">${nueva ? "(se arma solo; puedes cambiarlo ahora)" : "(no se puede cambiar)"}</span></label><input id="codigo" maxlength="30" value="${esc(o?.codigo || "")}" ${nueva ? "" : "disabled"} placeholder="MADELO"></div>
        <div class="campo"><label>Saludo de la encuesta <span class="nota">(opcional)</span></label><input id="saludo" maxlength="80" value="${esc(o?.saludo || "")}" placeholder="Ej.: ¡Hola, querido Madelover!"></div>
        <div class="campo"><label>Período <span class="nota">(aparece en los archivos)</span></label><input id="periodo" maxlength="40" value="${esc(o?.periodo || "")}" placeholder="Ej.: Diciembre 2026"></div>
        <div class="campo"><label>Total de integrantes <span class="nota">(para calcular la participación)</span></label><input id="total" type="number" min="1" value="${esc(o?.total || "")}"></div>
        <div class="campo"><label>Logo de la organización <span class="nota">(PNG o JPG)</span></label>
          <div class="logo-prev"><img id="logo-img" ${logo ? `src="${logo}"` : 'class="oculto"'} alt=""><input type="file" id="logo" accept="image/png,image/jpeg,image/webp"><button type="button" class="btn sec chico ${logo ? "" : "oculto"}" id="quitar-logo">Quitar</button></div></div>
        <div class="campo ancho"><label>Áreas <span class="nota">(una por línea; así aparecen en la encuesta${conResp ? ". Con respuestas recibidas, solo puedes agregar áreas" : ""})</span></label><textarea id="areas" placeholder="Administrativo&#10;Comercial&#10;Operativo">${esc((o?.areas || []).join("\n"))}</textarea></div>
        <div class="campo ancho"><label>Valores propios de la organización <span class="nota">(opcional, uno por línea; se suman a la lista base: ${esc(VALORES_BASE.join(", "))})</span></label><textarea id="valores" style="min-height:80px">${esc((o?.valoresPropios || []).join("\n"))}</textarea></div>
        <label class="check ancho"><input type="checkbox" id="en-ref" ${o?.enReferencia === false ? "" : "checked"}><div><b>Incluir en la Referencia CUVICO</b><span>Sus resultados se suman al promedio entre organizaciones, sin nombre. Desmárcalo si la medición no es representativa.</span></div></label>
        <label class="check ancho"><input type="checkbox" id="proposito" ${o?.proposito ? "checked" : ""} ${conResp ? "disabled" : ""}><div><b>Incluir el bloque de Propósito y Coherencia</b><span>Suma 4 preguntas. Se muestra en los resultados, pero no entra en el índice general.${conResp ? " No se puede cambiar porque ya hay respuestas." : ""}</span></div></label>
      </div>
      <div class="error" id="err"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end">${nueva ? '<button type="button" class="btn sec" id="cancelar">Cancelar</button>' : ""}<button class="btn">${nueva ? "Crear organización" : "Guardar cambios"}</button></div>
    </form>
    ${!nueva ? `<div class="zona-peligro"><h3>Borrar organización</h3><p style="margin:0 0 12px;color:var(--gris-texto)">Se borran la configuración y todas sus respuestas. No se puede deshacer.</p><button class="btn peligro" id="borrar-org">Borrar ${esc(o.nombre)}</button></div>` : ""}`;
  const $ = (id) => destino.querySelector(id);
  if (nueva) {
    $("#volver").onclick = vistaInicio; $("#cancelar").onclick = vistaInicio;
    let tocado = false;
    $("#codigo").addEventListener("input", () => (tocado = true));
    $("#nombre").addEventListener("input", () => { if (!tocado) $("#codigo").value = $("#nombre").value.toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30); });
  }
  $("#logo").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { logo = await leerLogo(f); $("#logo-img").src = logo; $("#logo-img").classList.remove("oculto"); $("#quitar-logo").classList.remove("oculto"); } catch { toast("No se pudo leer la imagen"); }
  });
  $("#quitar-logo").onclick = () => { logo = null; $("#logo-img").classList.add("oculto"); $("#quitar-logo").classList.add("oculto"); $("#logo").value = ""; };
  $("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const lineas = (id) => $(id).value.split("\n").map((x) => x.trim()).filter(Boolean);
    const datos = {
      nueva, codigo: nueva ? $("#codigo").value : o.codigo, nombre: $("#nombre").value, saludo: $("#saludo").value, periodo: $("#periodo").value,
      total: $("#total").value, areas: lineas("#areas"), valoresPropios: lineas("#valores"), proposito: $("#proposito").checked, enReferencia: $("#en-ref").checked, logo,
    };
    try {
      const cfg = await api("admin/empresa", { metodo: "POST", datos });
      S.ref = null;
      toast(nueva ? "Organización creada" : "Cambios guardados");
      if (nueva) abrirOrg(cfg.codigo, "participacion"); else { S.org = cfg; vistaOrg(); }
    } catch (ex) { $("#err").textContent = ex.message; }
  });
  $("#borrar-org")?.addEventListener("click", () => {
    const c = modal(`<h3>Borrar ${esc(o.nombre)}</h3><p>Se borrarán la organización y sus ${S.resps.length} respuestas. Para confirmar, escribe el código <b>${esc(o.codigo)}</b>.</p>
      <div class="campo"><input id="conf" autocomplete="off"></div><div class="error" id="e2"></div>
      <div class="modal-acciones"><button class="btn sec" id="no">Cancelar</button><button class="btn peligro" id="si">Borrar definitivamente</button></div>`);
    c.querySelector("#no").onclick = cerrarModal;
    c.querySelector("#si").onclick = async () => {
      try { await api("admin/borrar-empresa", { metodo: "POST", datos: { codigo: o.codigo, confirmacion: c.querySelector("#conf").value } }); cerrarModal(); toast("Organización borrada"); vistaInicio(); }
      catch (ex) { c.querySelector("#e2").textContent = ex.message; }
    };
  });
}

// ---------- arranque ----------
(async function iniciar() {
  if (!S.clave) return vistaLogin();
  try {
    await api("admin/login", { metodo: "POST" });
    document.getElementById("barra-acciones").classList.remove("oculto");
    const org = new URLSearchParams(location.search).get("org");
    org ? abrirOrg(org) : vistaInicio();
  } catch { vistaLogin(); }
})();
