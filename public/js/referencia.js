// Referencia CUVICO: promedio entre organizaciones (cada organización pesa lo mismo).
import { VERSION, PILARES, PATRONES } from "./instrumento.js";

export const MIN_ORGS = 5;      // la comparación se muestra a los clientes desde 5 organizaciones
export const MIN_RESP_ORG = 10; // una organización entra en la referencia con 10 respuestas o más

const r1 = (x) => Math.round(x * 10) / 10;
const prom = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export function elegibles(lista, excluir = null) {
  return lista.filter((o) => !o.demo && o.enReferencia !== false && o.version === VERSION && o.n >= MIN_RESP_ORG && o.codigo !== excluir);
}

export function calcularReferencia(lista, excluir = null) {
  const orgs = elegibles(lista, excluir);
  const pilares = {}, nPilar = {}, patrones = {};
  PILARES.forEach((p) => {
    const v = orgs.map((o) => o.pilares[p.key]).filter((x) => x != null);
    if (v.length) { pilares[p.key] = r1(prom(v)); nPilar[p.key] = v.length; }
  });
  PATRONES.forEach((p) => { const v = orgs.map((o) => o.patrones[p.key]).filter((x) => x != null); if (v.length) patrones[p.key] = r1(prom(v)); });
  const idx = orgs.map((o) => o.indice).filter((x) => x != null);
  const et = orgs.map((o) => o.enps?.trabajo).filter((x) => x != null);
  const es = orgs.map((o) => o.enps?.soluciones).filter((x) => x != null);
  return {
    n: orgs.length, personas: orgs.reduce((a, o) => a + o.n, 0), orgs,
    pilares, nPilar, patrones,
    indice: idx.length ? r1(prom(idx)) : null,
    enps: { trabajo: et.length ? Math.round(prom(et)) : null, soluciones: es.length ? Math.round(prom(es)) : null },
  };
}
