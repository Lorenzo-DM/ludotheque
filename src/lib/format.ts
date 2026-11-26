import { currentLocale, intlLocale, t } from "./i18n.svelte";

export const formatCurrency = (v: number | null | undefined) =>
  v == null || Number.isNaN(v) ? "—" : v.toLocaleString(intlLocale(), { style: "currency", currency: "EUR" });

/** Formats ISO "2024-03-12" according to the active locale (leaves non-ISO values unchanged) */
export function formatDate(v: string | null | undefined): string {
  if (!v) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (!m) return v;
  return currentLocale.value === "it" ? `${m[3]}/${m[2]}/${m[1]}` : `${m[1]}-${m[2]}-${m[3]}`;
}

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Lowercase and accent-stripped string for forgiving search */
export const normalizeText = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function timeAgo(ts: number): string {
  if (!ts) return t("time.never");
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  if (days <= 0) return t("time.today");
  if (days === 1) return t("time.yesterday");
  return t("time.daysAgo", { days });
}
