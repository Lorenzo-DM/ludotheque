import type { Game, Collector, Console } from "./types";
export { euro } from "./format";

export interface PerPiattaforma {
  piattaforma: string;
  titoli: number;
  spesa: number;
  prezzoMedio: number; // media sui soli titoli con prezzo
}

export function perPiattaforma(giochi: Game[]): PerPiattaforma[] {
  const mappa = new Map<string, { n: number; conPrezzo: number; spesa: number }>();
  for (const g of giochi) {
    const chiave = g.piattaforma || "—";
    const e = mappa.get(chiave) ?? { n: 0, conPrezzo: 0, spesa: 0 };
    e.n++;
    if (g.pagato != null) {
      e.conPrezzo++;
      e.spesa += g.pagato;
    }
    mappa.set(chiave, e);
  }
  return [...mappa.entries()]
    .map(([piattaforma, { n, conPrezzo, spesa }]) => ({
      piattaforma,
      titoli: n,
      spesa,
      prezzoMedio: conPrezzo > 0 ? spesa / conPrezzo : 0
    }))
    .sort((a, b) => b.titoli - a.titoli || a.piattaforma.localeCompare(b.piattaforma));
}

type Pezzo = Game | Collector | Console;
const spesaDi = (p: Pezzo): number | null => ("pagato" in p ? p.pagato : p.pagata) ?? null;
const dataDi = (p: Pezzo): string | null => ("acquistatoIl" in p ? p.acquistatoIl : p.acquistataIl) ?? null;

export function riepilogo(giochi: Game[], collector: Collector[], consoles: Console[]) {
  const pezzi: Pezzo[] = [...giochi, ...collector, ...consoles];
  const sigillatoDi = (p: Pezzo) => ("sigillato" in p ? p.sigillato : p.sigillata);
  const completoDi = (p: Pezzo) => ("completo" in p ? p.completo : "completa" in p ? p.completa : false);
  const conPrezzo = pezzi.map(spesaDi).filter((v): v is number => v != null);
  const spesaTot = conPrezzo.reduce((s, v) => s + v, 0);
  return {
    totaleTitoli: giochi.length,
    totaleCollector: collector.length,
    totaleConsole: consoles.length,
    totalePezzi: pezzi.length,
    spesaTotale: spesaTot,
    prezzoMedio: conPrezzo.length ? spesaTot / conPrezzo.length : 0,
    sigillati: pezzi.filter(sigillatoDi).length,
    completi: pezzi.filter(completoDi).length,
    steelbook: giochi.filter((g) => g.steelbook).length,
    regali: giochi.filter((g) => g.regalo).length
  };
}

/** Spesa per anno di acquisto, divisa per categoria */
export function spesaPerAnno(giochi: Game[], collector: Collector[], consoles: Console[]) {
  const anni = new Map<string, { giochi: number; collector: number; console: number }>();
  const aggiungi = (p: Pezzo, cat: "giochi" | "collector" | "console") => {
    const anno = /^(\d{4})/.exec(dataDi(p) ?? "")?.[1];
    const spesa = spesaDi(p);
    if (!anno || spesa == null) return;
    const e = anni.get(anno) ?? { giochi: 0, collector: 0, console: 0 };
    e[cat] += spesa;
    anni.set(anno, e);
  };
  giochi.forEach((p) => aggiungi(p, "giochi"));
  collector.forEach((p) => aggiungi(p, "collector"));
  consoles.forEach((p) => aggiungi(p, "console"));
  const ordinati = [...anni.entries()].sort(([a], [b]) => a.localeCompare(b));
  return {
    anni: ordinati.map(([a]) => a),
    giochi: ordinati.map(([, v]) => v.giochi),
    collector: ordinati.map(([, v]) => v.collector),
    console: ordinati.map(([, v]) => v.console)
  };
}
