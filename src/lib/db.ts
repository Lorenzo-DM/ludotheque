import Dexie, { type EntityTable, type Table, liveQuery } from "dexie";
import { readable } from "svelte/store";
import type { Game, Collector, Console, WishlistItem, RigaBase } from "./types";

export const TABELLE = ["giochi", "collector", "console", "wishlist"] as const;
export type Tabella = (typeof TABELLE)[number];

/** Riga generica (per codice che lavora su qualsiasi tabella) */
export type RigaDb = RigaBase & Record<string, any>;

export const db = new Dexie("collezione-videoludica") as Dexie & {
  giochi: EntityTable<Game, "id">;
  collector: EntityTable<Collector, "id">;
  console: EntityTable<Console, "id">;
  wishlist: EntityTable<WishlistItem, "id">;
};

db.version(1).stores({
  giochi: "++id, nome, piattaforma, updatedAt",
  collector: "++id, nome, piattaforma, updatedAt",
  console: "++id, nome, updatedAt",
  wishlist: "++id, nome, piattaforma, updatedAt"
});

// v2: uid globale per riga (la sync non dipende più dagli id locali) + tombstone.
// Le righe esistenti ricevono un uid deterministico basato sull'id: la vecchia
// sync allineava gli id fra dispositivi, così le stesse righe restano abbinate.
db.version(2)
  .stores({
    giochi: "++id, &uid, nome, piattaforma, updatedAt",
    collector: "++id, &uid, nome, piattaforma, updatedAt",
    console: "++id, &uid, nome, updatedAt",
    wishlist: "++id, &uid, nome, piattaforma, updatedAt"
  })
  .upgrade(async (tx) => {
    for (const t of TABELLE) {
      await tx.table(t).toCollection().modify((r: RigaDb) => {
        if (!r.uid) r.uid = `legacy-${r.id}`;
      });
    }
  });

/** Accesso non tipizzato a una tabella (evita le union di tipi Dexie) */
export const tabella = (t: Tabella) => db.table(t) as Table<RigaDb, number>;

/** Dexie liveQuery -> Svelte readable store: si aggiorna a ogni modifica del DB */
export function live<T>(query: () => T | Promise<T>) {
  return readable(undefined as T, (set) => {
    const sub = liveQuery(query).subscribe({
      next: (v) => set(v as T),
      error: (e) => console.error(e)
    });
    return () => sub.unsubscribe();
  });
}

/** Righe non eliminate di una tabella */
export const righeAttive = <T = RigaDb>(t: Tabella) =>
  tabella(t).filter((r) => !r.eliminato).toArray() as Promise<T[]>;

export const nuovoTimestamp = () => Date.now();

/** ID casuale (funziona anche fuori da contesti sicuri, a differenza di randomUUID) */
export function nuovoUid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function eliminaSoft(t: Tabella, id: number) {
  await tabella(t).update(id, { eliminato: true, updatedAt: nuovoTimestamp() });
}

export async function ripristina(t: Tabella, id: number) {
  await tabella(t).update(id, { eliminato: false, updatedAt: nuovoTimestamp() });
}

/**
 * Unisce righe provenienti da un altro dispositivo o da un backup:
 * last-write-wins per uid. Ritorna il numero di righe applicate.
 */
export async function unisciRighe(t: Tabella, righe: unknown[]): Promise<number> {
  const tab = tabella(t);
  let applicate = 0;
  await db.transaction("rw", tab, async () => {
    for (const x of righe) {
      if (!x || typeof x !== "object") continue;
      const { id: _id, ...remota } = x as RigaDb;
      if (typeof remota.uid !== "string" || typeof remota.updatedAt !== "number") continue;
      const locale = await tab.where("uid").equals(remota.uid).first();
      if (locale && locale.updatedAt >= remota.updatedAt) continue;
      if (locale) await tab.put({ ...remota, id: locale.id });
      else await tab.add(remota as RigaDb);
      applicate++;
    }
  });
  return applicate;
}

/** Aggiunge righe nuove (es. da foglio ODS) in fondo all'ordine manuale */
export async function aggiungiNuove(t: Tabella, righe: RigaDb[]): Promise<number> {
  const tab = tabella(t);
  const esistenti = await righeAttive(t);
  const base = esistenti.reduce((m, r) => Math.max(m, (r.ordine ?? 0) + 1), 0);
  const ora = nuovoTimestamp();
  await tab.bulkAdd(
    righe.map(({ id: _id, ...r }, i) => ({ ...r, uid: nuovoUid(), ordine: base + i, eliminato: false, updatedAt: ora }))
  );
  return righe.length;
}

/** Sostituisce l'intera tabella (le righe vecchie diventano tombstone, così la sync le elimina ovunque) */
export async function sostituisciTutto(t: Tabella, righe: RigaDb[]): Promise<number> {
  const tab = tabella(t);
  const ora = nuovoTimestamp();
  await db.transaction("rw", tab, async () => {
    await tab.toCollection().modify((r: RigaDb) => {
      r.eliminato = true;
      r.updatedAt = ora;
    });
    for (const [i, { id: _id, ...r }] of righe.entries()) {
      const uid = typeof r.uid === "string" ? r.uid : nuovoUid();
      const locale = await tab.where("uid").equals(uid).first();
      await tab.put({ ...r, uid, ordine: r.ordine ?? i, eliminato: false, updatedAt: ora + 1, ...(locale ? { id: locale.id } : {}) });
    }
  });
  return righe.length;
}
