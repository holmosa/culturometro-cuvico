import { getStore } from "@netlify/blobs";

// En pruebas locales (tools/dev.mjs) se inyecta un almacén en memoria.
export function store() {
  if (globalThis.__CULTUROMETRO_STORE__) return globalThis.__CULTUROMETRO_STORE__;
  return getStore({ name: "culturometro", consistency: "strong" });
}
