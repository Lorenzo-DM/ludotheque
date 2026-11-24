// Import del foglio .ods/.xlsx con SheetJS.
// Usato sia dallo script CLI (scripts/import-ods.ts) sia dal bottone nell'app.
import * as XLSX from "xlsx";
import type { Game, Collector, Console, WishlistItem } from "./types";

const s = (v: unknown) => (v == null || String(v).trim() === "" ? "" : String(v).trim());

const VERO = new Set(["si", "sì", "s", "x", "true", "vero", "1", "yes", "y", "ok", "✓", "✔", "✅"]);
const bool = (v: unknown) => (typeof v === "boolean" ? v : VERO.has(s(v).toLowerCase()));

const num = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let t = s(v).replace(/[^\d.,-]/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
};

const iso = (y: number, m: number, d: number) =>
  `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const data = (v: unknown): string | null => {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
  const t = s(v);
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const anno = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return iso(anno, Number(m[2]), Number(m[1]));
  }
  return t;
};

export interface ImportResult {
  giochi: Game[];
  collector: Collector[];
  console: Console[];
  wishlist: WishlistItem[];
}

export function parseWorkbook(buf: ArrayBuffer): ImportResult {
  const wb = XLSX.read(buf, { type: "array", cellDates: true });

  const rows = (name: string): Record<string, unknown>[] => {
    const sheet = wb.Sheets[name];
    if (!sheet) return [];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  };

  const getStore = (r: Record<string, unknown>) => s(r["Store"] || r["Origine"] || r["Negozio"] || r["Provenienza"]);

  return {
    giochi: rows("Giochi").filter((r) => s(r["Nome"])).map((r, i) => ({
      ordine: i,
      nome: s(r["Nome"]),
      piattaforma: s(r["Piattaforma"]) || "Altro",
      store: getStore(r),
      sigillato: bool(r["Sigillato"]),
      completo: bool(r["Completo"]),
      steelbook: bool(r["Steelbook"]),
      regalo: bool(r["Regalo"]),
      pagato: num(r["Pagato"]),
      acquistatoIl: data(r["Acquistato il"]),
      note: s(r["Note"]),
      updatedAt: Date.now()
    })),
    collector: rows("Collector").filter((r) => s(r["Nome"])).map((r, i) => ({
      ordine: i,
      nome: s(r["Nome"]),
      acquistataIl: data(r["Acquistata il"]),
      pagata: num(r["Pagata"]),
      sigillata: bool(r["Sigillata"]),
      completa: bool(r["Completa"]),
      piattaforma: s(r["Piattaforma"]) || "Altro",
      note: s(r["Note"]),
      store: getStore(r),
      updatedAt: Date.now()
    })),
    console: rows("Console").filter((r) => s(r["Nome"])).map((r, i) => ({
      ordine: i,
      nome: s(r["Nome"]),
      store: getStore(r),
      acquistataIl: data(r["Acquistata il"]),
      pagata: num(r["Pagata"]),
      boxata: bool(r["Boxata"]),
      sigillata: bool(r["Sigillata"]),
      note: s(r["Note"]),
      slug: s(r["Slug"]),
      updatedAt: Date.now()
    })),
    wishlist: rows("Wishlist").filter((r) => s(r["Nome"])).map((r, i) => ({
      ordine: i,
      nome: s(r["Nome"]),
      piattaforma: s(r["Piattaforma"]) || "Altro",
      store: getStore(r),
      prezzoMax: num(r["Prezzo massimo"]),
      note: s(r["Note"]),
      updatedAt: Date.now()
    }))
  };
}
