// API del Culturómetro CUVICO (Netlify Functions + Netlify Blobs).
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { store } from "./lib/store.mjs";
import { DEMO_CONFIG, generarDemo } from "./lib/demo.mjs";
import {
  VERSION, ANTIGUEDAD, EDAD, ENPS, VALORES_A_ELEGIR, itemsActivos, listaValores,
} from "../../public/js/instrumento.js";
import { calcular } from "../../public/js/calculos.js";

export const config = { path: "/api/*" };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const error = (msg, status = 400) => json({ error: msg }, status);

const KEY_CLAVE = "config/clave";
const keyEmpresa = (c) => `empresas/${c}`;
const prefijoResp = (c) => `resp/${c}/`;

function limpiarCodigo(c) {
  return String(c || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
}
const hash = (salt, clave) => createHash("sha256").update(salt + "::" + clave).digest("hex");
function iguales(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

async function leer(s, key) {
  const v = await s.get(key, { type: "json" });
  return v ?? null;
}
async function listarClaves(s, prefix) {
  const { blobs } = await s.list({ prefix });
  return blobs.map((b) => b.key);
}

async function claveConfigurada(s) {
  return !!(process.env.CULTUROMETRO_CLAVE || (await leer(s, KEY_CLAVE)));
}
async function autorizado(s, req) {
  const dada = req.headers.get("x-clave") || "";
  if (!dada) return false;
  if (process.env.CULTUROMETRO_CLAVE && iguales(dada, process.env.CULTUROMETRO_CLAVE)) return true;
  const guardada = await leer(s, KEY_CLAVE);
  return !!(guardada && iguales(hash(guardada.salt, dada), guardada.hash));
}

function publica(cfg) {
  return {
    codigo: cfg.codigo, nombre: cfg.nombre, saludo: cfg.saludo || "", areas: cfg.areas || [],
    abierta: !!cfg.abierta, proposito: !!cfg.proposito, logo: cfg.logo || null,
    valores: listaValores(cfg), valoresPropios: cfg.valoresPropios || [], version: VERSION,
  };
}

function validarRespuesta(b, cfg) {
  const out = { v: VERSION };
  if (!(cfg.areas || []).includes(b.area)) return [null, "Área no válida"];
  if (!ANTIGUEDAD.some((a) => a.key === b.antig)) return [null, "Antigüedad no válida"];
  if (!EDAD.some((e) => e.key === b.edad)) return [null, "Edad no válida"];
  Object.assign(out, { area: b.area, antig: b.antig, edad: b.edad, items: {}, enps: {} });
  for (const it of itemsActivos(cfg)) {
    const v = b.items && b.items[it.id];
    if (!Number.isInteger(v) || v < 1 || v > 7) return [null, `Falta responder ${it.id}`];
    out.items[it.id] = v;
  }
  for (const e of ENPS) {
    const v = b.enps && b.enps[e.key];
    if (!Number.isInteger(v) || v < 0 || v > 10) return [null, "Falta responder la recomendación"];
    out.enps[e.key] = v;
  }
  for (const campo of ["vividos", "faltantes"]) {
    const arr = Array.isArray(b[campo]) ? b[campo].map((x) => String(x).trim().slice(0, 40)).filter(Boolean) : [];
    if (arr.length !== VALORES_A_ELEGIR) return [null, `Elige ${VALORES_A_ELEGIR} valores`];
    out[campo] = arr;
  }
  out.cambio = String(b.cambio || "").trim().slice(0, 1000);
  return [out, null];
}

async function contarRespuestas(s, codigo) {
  return (await listarClaves(s, prefijoResp(codigo))).length;
}

export default async (req) => {
  const s = store();
  const url = new URL(req.url);
  const ruta = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const metodo = req.method.toUpperCase();
  let body = {};
  if (metodo === "POST") { try { body = await req.json(); } catch { body = {}; } }

  try {
    // ---------- públicas ----------
    if (ruta === "empresa" && metodo === "GET") {
      const cfg = await leer(s, keyEmpresa(limpiarCodigo(url.searchParams.get("codigo"))));
      if (!cfg) return error("No encontramos esta organización. Revisa el enlace.", 404);
      return json(publica(cfg));
    }
    if (ruta === "responder" && metodo === "POST") {
      const codigo = limpiarCodigo(body.codigo);
      const cfg = await leer(s, keyEmpresa(codigo));
      if (!cfg) return error("No encontramos esta organización.", 404);
      if (!cfg.abierta) return error("La encuesta está cerrada en este momento.", 403);
      const [resp, err] = validarRespuesta(body, cfg);
      if (err) return error(err);
      const id = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
      resp.id = id;
      resp.t = new Date().toISOString();
      await s.setJSON(prefijoResp(codigo) + id, resp);
      return json({ ok: true });
    }

    // ---------- panel ----------
    if (ruta === "admin/estado" && metodo === "GET") {
      return json({ configurada: await claveConfigurada(s) });
    }
    if (ruta === "admin/crear-clave" && metodo === "POST") {
      if (await claveConfigurada(s)) return error("La clave ya fue creada.", 409);
      const clave = String(body.clave || "");
      if (clave.length < 6) return error("La clave debe tener al menos 6 caracteres.");
      const salt = randomBytes(16).toString("hex");
      await s.setJSON(KEY_CLAVE, { salt, hash: hash(salt, clave), creada: new Date().toISOString() });
      return json({ ok: true });
    }
    if (!ruta.startsWith("admin/")) return error("Ruta no encontrada", 404);
    if (!(await autorizado(s, req))) return error("Clave incorrecta.", 401);

    if (ruta === "admin/login") return json({ ok: true });

    if (ruta === "admin/cambiar-clave" && metodo === "POST") {
      const clave = String(body.nueva || "");
      if (clave.length < 6) return error("La clave debe tener al menos 6 caracteres.");
      const salt = randomBytes(16).toString("hex");
      await s.setJSON(KEY_CLAVE, { salt, hash: hash(salt, clave), creada: new Date().toISOString() });
      return json({ ok: true });
    }

    if (ruta === "admin/empresas" && metodo === "GET") {
      const claves = await listarClaves(s, "empresas/");
      const lista = [];
      for (const k of claves) {
        const cfg = await leer(s, k);
        if (!cfg) continue;
        lista.push({ codigo: cfg.codigo, nombre: cfg.nombre, abierta: !!cfg.abierta, total: cfg.total || null,
          periodo: cfg.periodo || "", demo: !!cfg.demo, creada: cfg.creada, respuestas: await contarRespuestas(s, cfg.codigo) });
      }
      lista.sort((a, b) => (a.demo - b.demo) || String(b.creada).localeCompare(String(a.creada)));
      return json(lista);
    }

    if (ruta === "admin/empresa" && metodo === "GET") {
      const cfg = await leer(s, keyEmpresa(limpiarCodigo(url.searchParams.get("codigo"))));
      if (!cfg) return error("No existe", 404);
      return json(cfg);
    }

    if (ruta === "admin/empresa" && metodo === "POST") {
      const nueva = !!body.nueva;
      const codigo = limpiarCodigo(body.codigo || body.nombre);
      if (!codigo) return error("Falta el código de la organización.");
      if (codigo === "DEMO" && nueva) return error("El código DEMO está reservado para la organización de prueba.");
      const previa = await leer(s, keyEmpresa(codigo));
      if (nueva && previa) return error("Ya existe una organización con ese código.", 409);
      if (!nueva && !previa) return error("No existe", 404);
      const nombre = String(body.nombre || "").trim().slice(0, 80);
      if (!nombre) return error("Falta el nombre.");
      const areas = (Array.isArray(body.areas) ? body.areas : []).map((a) => String(a).trim().slice(0, 50)).filter(Boolean);
      if (!areas.length) return error("Agrega al menos un área.");
      if (previa && (await contarRespuestas(s, codigo)) > 0) {
        const quitadas = (previa.areas || []).filter((a) => !areas.includes(a));
        if (quitadas.length) return error(`No se puede quitar ${quitadas.map((q) => `"${q}"`).join(", ")}: ya hay respuestas con esa área. Puedes agregar áreas nuevas.`);
        if (!!previa.proposito !== !!body.proposito) return error("No se puede activar o desactivar Propósito cuando ya hay respuestas.");
      }
      const cfg = {
        ...(previa || {}),
        codigo, nombre, areas,
        saludo: String(body.saludo || "").trim().slice(0, 80),
        total: body.total ? Math.max(1, parseInt(body.total, 10) || 0) || null : null,
        periodo: String(body.periodo || "").trim().slice(0, 40),
        proposito: !!body.proposito,
        valoresPropios: (Array.isArray(body.valoresPropios) ? body.valoresPropios : []).map((v) => String(v).trim().slice(0, 40)).filter(Boolean).slice(0, 15),
        logo: body.logo === undefined ? (previa?.logo || null) : (body.logo || null),
        enReferencia: body.enReferencia === undefined ? (previa?.enReferencia !== false) : body.enReferencia !== false,
        abierta: previa ? !!previa.abierta : false,
        creada: previa?.creada || new Date().toISOString(),
        version: VERSION,
      };
      if (cfg.logo && cfg.logo.length > 600000) return error("El logo es muy pesado. Usa una imagen más liviana.");
      await s.setJSON(keyEmpresa(codigo), cfg);
      return json(cfg);
    }

    if (ruta === "admin/abrir" && metodo === "POST") {
      const codigo = limpiarCodigo(body.codigo);
      const cfg = await leer(s, keyEmpresa(codigo));
      if (!cfg) return error("No existe", 404);
      cfg.abierta = !!body.abierta;
      cfg[cfg.abierta ? "abiertaEn" : "cerradaEn"] = new Date().toISOString();
      await s.setJSON(keyEmpresa(codigo), cfg);
      return json({ ok: true, abierta: cfg.abierta });
    }

    if (ruta === "admin/respuestas" && metodo === "GET") {
      const codigo = limpiarCodigo(url.searchParams.get("codigo"));
      const claves = await listarClaves(s, prefijoResp(codigo));
      const out = [];
      for (const k of claves) { const r = await leer(s, k); if (r) out.push(r); }
      out.sort((a, b) => String(a.t).localeCompare(String(b.t)));
      return json(out);
    }

    if (ruta === "admin/borrar-respuesta" && metodo === "POST") {
      const codigo = limpiarCodigo(body.codigo);
      const id = String(body.id || "").replace(/[^a-z0-9-]/gi, "");
      if (!id) return error("Falta la respuesta.");
      await s.delete(prefijoResp(codigo) + id);
      return json({ ok: true });
    }

    if (ruta === "admin/borrar-empresa" && metodo === "POST") {
      const codigo = limpiarCodigo(body.codigo);
      const cfg = await leer(s, keyEmpresa(codigo));
      if (!cfg) return error("No existe", 404);
      if (limpiarCodigo(body.confirmacion) !== codigo) return error("Escribe el código exacto para confirmar.");
      for (const k of await listarClaves(s, prefijoResp(codigo))) await s.delete(k);
      await s.delete(keyEmpresa(codigo));
      return json({ ok: true });
    }

    if (ruta === "admin/referencia" && metodo === "GET") {
      const out = [];
      for (const k of await listarClaves(s, "empresas/")) {
        const cfg = await leer(s, k);
        if (!cfg || cfg.demo) continue;
        const resps = [];
        for (const rk of await listarClaves(s, prefijoResp(cfg.codigo))) { const r = await leer(s, rk); if (r) resps.push(r); }
        const R = calcular(resps, cfg);
        out.push({
          codigo: cfg.codigo, nombre: cfg.nombre, periodo: cfg.periodo || "", version: cfg.version || VERSION, n: R.n,
          enReferencia: cfg.enReferencia !== false, proposito: !!cfg.proposito, indice: R.indice,
          pilares: Object.fromEntries(R.pilares.map((p) => [p.key, p.pct])),
          enps: { trabajo: R.enps.trabajo.score, soluciones: R.enps.soluciones.score },
          patrones: Object.fromEntries(R.patrones.map((p) => [p.key, p.intensidad])),
        });
      }
      out.sort((a, b) => a.nombre.localeCompare(b.nombre));
      return json(out);
    }

    if (ruta === "admin/referencia-incluir" && metodo === "POST") {
      const codigo = limpiarCodigo(body.codigo);
      const cfg = await leer(s, keyEmpresa(codigo));
      if (!cfg) return error("No existe", 404);
      cfg.enReferencia = !!body.incluir;
      await s.setJSON(keyEmpresa(codigo), cfg);
      return json({ ok: true });
    }

    if (ruta === "admin/demo" && metodo === "POST") {
      for (const k of await listarClaves(s, prefijoResp("DEMO"))) await s.delete(k);
      await s.setJSON(keyEmpresa("DEMO"), { ...DEMO_CONFIG, creada: new Date().toISOString(), version: VERSION });
      const resps = generarDemo(60);
      for (const r of resps) await s.setJSON(prefijoResp("DEMO") + r.id, r);
      return json({ ok: true, respuestas: resps.length });
    }

    return error("Ruta no encontrada", 404);
  } catch (e) {
    console.error(e);
    return error("Error del servidor. Intenta de nuevo en un momento.", 500);
  }
};
