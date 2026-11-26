// Spreadsheet (.ods/.xlsx) import via SheetJS.
// Used by both the CLI script (scripts/import-ods.ts) and the in-app import button.
// Supports both English and legacy Italian sheet/column headers.
import * as XLSX from "xlsx";
import type { Game, Collector, Console, WishlistItem } from "./types";

const s = (v: unknown) => (v == null || String(v).trim() === "" ? "" : String(v).trim());

const TRUTHY = new Set(["yes", "y", "true", "1", "x", "ok", "si", "sì", "s", "vero", "✓", "✔", "✅"]);
const bool = (v: unknown) => (typeof v === "boolean" ? v : TRUTHY.has(s(v).toLowerCase()));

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

const parseDate = (v: unknown): string | null => {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
  const t = s(v);
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return iso(year, Number(m[2]), Number(m[1]));
  }
  return t;
};

export interface ImportResult {
  games: Game[];
  collectors: Collector[];
  consoles: Console[];
  wishlist: WishlistItem[];
}

export function parseWorkbook(buf: ArrayBuffer): ImportResult {
  const wb = XLSX.read(buf, { type: "array", cellDates: true });

  const rows = (...names: string[]): Record<string, unknown>[] => {
    for (const name of names) {
      const sheet = wb.Sheets[name];
      if (sheet) return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
    }
    return [];
  };

  const getStore = (r: Record<string, unknown>) =>
    s(r["Store"] || r["Origin"] || r["Source"] || r["Origine"] || r["Negozio"] || r["Provenienza"]);

  return {
    games: rows("Games", "Giochi").filter((r) => s(r["Name"] || r["Nome"])).map((r, i) => ({
      order: i,
      name: s(r["Name"] || r["Nome"]),
      platform: s(r["Platform"] || r["Piattaforma"]) || "Other",
      store: getStore(r),
      sealed: bool(r["Sealed"] ?? r["Sigillato"]),
      complete: bool(r["Complete"] ?? r["Completo"]),
      steelbook: bool(r["Steelbook"]),
      gift: bool(r["Gift"] ?? r["Regalo"]),
      paid: num(r["Paid"] ?? r["Pagato"]),
      purchasedAt: parseDate(r["Purchased on"] ?? r["Purchased At"] ?? r["Acquistato il"]),
      notes: s(r["Notes"] || r["Note"]),
      updatedAt: Date.now()
    })),
    collectors: rows("Collectors", "Collector's Editions", "Collector").filter((r) => s(r["Name"] || r["Nome"])).map((r, i) => ({
      order: i,
      name: s(r["Name"] || r["Nome"]),
      purchasedAt: parseDate(r["Purchased on"] ?? r["Purchased At"] ?? r["Acquistata il"]),
      paid: num(r["Paid"] ?? r["Pagata"]),
      sealed: bool(r["Sealed"] ?? r["Sigillata"]),
      complete: bool(r["Complete"] ?? r["Completa"]),
      platform: s(r["Platform"] || r["Piattaforma"]) || "Other",
      notes: s(r["Notes"] || r["Note"]),
      store: getStore(r),
      updatedAt: Date.now()
    })),
    consoles: rows("Consoles", "Console").filter((r) => s(r["Name"] || r["Nome"])).map((r, i) => ({
      order: i,
      name: s(r["Name"] || r["Nome"]),
      store: getStore(r),
      purchasedAt: parseDate(r["Purchased on"] ?? r["Purchased At"] ?? r["Acquistata il"]),
      paid: num(r["Paid"] ?? r["Pagata"]),
      boxed: bool(r["Boxed"] ?? r["Boxata"]),
      sealed: bool(r["Sealed"] ?? r["Sigillata"]),
      notes: s(r["Notes"] || r["Note"]),
      slug: s(r["Slug"]),
      updatedAt: Date.now()
    })),
    wishlist: rows("Wishlist").filter((r) => s(r["Name"] || r["Nome"])).map((r, i) => ({
      order: i,
      name: s(r["Name"] || r["Nome"]),
      platform: s(r["Platform"] || r["Piattaforma"]) || "Other",
      store: getStore(r),
      maxPrice: num(r["Max Price"] ?? r["Max price"] ?? r["Prezzo massimo"]),
      notes: s(r["Notes"] || r["Note"]),
      updatedAt: Date.now()
    }))
  };
}
