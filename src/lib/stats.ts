import type { Game, Collector, Console } from "./types";
export { formatCurrency } from "./format";

export interface PlatformStats {
  platform: string;
  titles: number;
  spend: number;
  avgPrice: number; // average across priced titles only
}

export function byPlatform(games: Game[]): PlatformStats[] {
  const map = new Map<string, { n: number; priced: number; spend: number }>();
  for (const g of games) {
    const key = g.platform || "—";
    const e = map.get(key) ?? { n: 0, priced: 0, spend: 0 };
    e.n++;
    if (g.paid != null) {
      e.priced++;
      e.spend += g.paid;
    }
    map.set(key, e);
  }
  return [...map.entries()]
    .map(([platform, { n, priced, spend }]) => ({
      platform,
      titles: n,
      spend,
      avgPrice: priced > 0 ? spend / priced : 0
    }))
    .sort((a, b) => b.titles - a.titles || a.platform.localeCompare(b.platform));
}

type Item = Game | Collector | Console;

export function getSummary(games: Game[], collectors: Collector[], consoles: Console[]) {
  const items: Item[] = [...games, ...collectors, ...consoles];
  const isComplete = (p: Item) => ("complete" in p ? p.complete : false);
  const priced = items.map((p) => p.paid ?? null).filter((v): v is number => v != null);
  const totalSpend = priced.reduce((s, v) => s + v, 0);
  return {
    totalTitles: games.length,
    totalCollectors: collectors.length,
    totalConsoles: consoles.length,
    totalItems: items.length,
    totalSpend,
    avgPrice: priced.length ? totalSpend / priced.length : 0,
    sealed: items.filter((p) => p.sealed).length,
    complete: items.filter(isComplete).length,
    steelbook: games.filter((g) => g.steelbook).length,
    gifts: games.filter((g) => g.gift).length
  };
}

/** Spending by purchase year, broken down by category */
export function spendingByYear(games: Game[], collectors: Collector[], consoles: Console[]) {
  const years = new Map<string, { games: number; collectors: number; consoles: number }>();
  const add = (p: Item, cat: "games" | "collectors" | "consoles") => {
    const year = /^(\d{4})/.exec(p.purchasedAt ?? "")?.[1];
    const spend = p.paid ?? null;
    if (!year || spend == null) return;
    const e = years.get(year) ?? { games: 0, collectors: 0, consoles: 0 };
    e[cat] += spend;
    years.set(year, e);
  };
  games.forEach((p) => add(p, "games"));
  collectors.forEach((p) => add(p, "collectors"));
  consoles.forEach((p) => add(p, "consoles"));
  const sorted = [...years.entries()].sort(([a], [b]) => a.localeCompare(b));
  return {
    years: sorted.map(([y]) => y),
    games: sorted.map(([, v]) => v.games),
    collectors: sorted.map(([, v]) => v.collectors),
    consoles: sorted.map(([, v]) => v.consoles)
  };
}
