export const euro = (v: number | null | undefined) =>
  v == null || Number.isNaN(v) ? "—" : v.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

/** "2024-03-12" -> "12/03/2024" (lascia invariati valori non ISO) */
export function dataIt(v: string | null | undefined): string {
  if (!v) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
}

export const oggiIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Minuscolo e senza accenti, per una ricerca tollerante */
export const normalizza = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function tempoFa(ts: number): string {
  if (!ts) return "mai";
  const giorni = Math.floor((Date.now() - ts) / 86_400_000);
  if (giorni <= 0) return "oggi";
  if (giorni === 1) return "ieri";
  return `${giorni} giorni fa`;
}
