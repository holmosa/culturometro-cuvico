// Servidor local de prueba: sirve /public y la API con un almacén en memoria (persistido en tools/.datos.json).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archivo = path.join(raiz, "tools", ".datos.json");
const datos = new Map(fs.existsSync(archivo) ? Object.entries(JSON.parse(fs.readFileSync(archivo, "utf8"))) : []);
const guardar = () => fs.writeFileSync(archivo, JSON.stringify(Object.fromEntries(datos)));
globalThis.__CULTUROMETRO_STORE__ = {
  async get(k) { return datos.has(k) ? JSON.parse(datos.get(k)) : null; },
  async setJSON(k, v) { datos.set(k, JSON.stringify(v)); guardar(); },
  async delete(k) { datos.delete(k); guardar(); },
  async list({ prefix = "" } = {}) { return { blobs: [...datos.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
};
const { default: api } = await import("../netlify/functions/api.mjs");
const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".txt": "text/plain" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await api(new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = url.pathname === "/" ? "/index.html" : url.pathname === "/panel" ? "/panel.html" : url.pathname;
  const f = path.join(raiz, "public", decodeURIComponent(p));
  if (!f.startsWith(path.join(raiz, "public")) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("No encontrado"); return; }
  res.writeHead(200, { "content-type": tipos[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 8888, () => console.log("Culturómetro local en http://localhost:" + (process.env.PORT || 8888)));
