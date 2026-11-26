import Dexie, { type EntityTable, type Table, liveQuery } from "dexie";
import { readable } from "svelte/store";
import type { Game, Collector, Console, WishlistItem, BaseRow } from "./types";

export const TABLES = ["games", "collectors", "consoles", "wishlist"] as const;
export type TableName = (typeof TABLES)[number];

/** Generic row (for code operating on any table) */
export type DbRow = BaseRow & Record<string, any>;

export const db = new Dexie("ludotheque") as Dexie & {
  games: EntityTable<Game, "id">;
  collectors: EntityTable<Collector, "id">;
  consoles: EntityTable<Console, "id">;
  wishlist: EntityTable<WishlistItem, "id">;
};

db.version(1).stores({
  games: "++id, &uid, name, platform, updatedAt",
  collectors: "++id, &uid, name, platform, updatedAt",
  consoles: "++id, &uid, name, updatedAt",
  wishlist: "++id, &uid, name, platform, updatedAt"
});

/** Untyped table accessor (avoids Dexie union type issues) */
export const getTable = (t: TableName) => db.table(t) as Table<DbRow, number>;

/** Dexie liveQuery -> Svelte readable store: updates on every DB change */
export function live<T>(query: () => T | Promise<T>) {
  return readable(undefined as T, (set) => {
    const sub = liveQuery(query).subscribe({
      next: (v) => set(v as T),
      error: (e) => console.error(e)
    });
    return () => sub.unsubscribe();
  });
}

/** Non-deleted rows of a table */
export const activeRows = <T = DbRow>(t: TableName) =>
  getTable(t).filter((r) => !r.deleted).toArray() as Promise<T[]>;

export const nowTimestamp = () => Date.now();

/** Random ID (works outside secure contexts, unlike crypto.randomUUID) */
export function newUid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function softDelete(t: TableName, id: number) {
  await getTable(t).update(id, { deleted: true, updatedAt: nowTimestamp() });
}

export async function restoreRow(t: TableName, id: number) {
  await getTable(t).update(id, { deleted: false, updatedAt: nowTimestamp() });
}

/**
 * Merges rows coming from another device or a backup:
 * last-write-wins per uid. Returns the number of applied rows.
 */
export async function mergeRows(t: TableName, rows: unknown[]): Promise<number> {
  const tab = getTable(t);
  let applied = 0;
  await db.transaction("rw", tab, async () => {
    for (const x of rows) {
      if (!x || typeof x !== "object") continue;
      const { id: _id, ...remote } = x as DbRow;
      if (typeof remote.uid !== "string" || typeof remote.updatedAt !== "number") continue;
      const local = await tab.where("uid").equals(remote.uid).first();
      if (local && local.updatedAt >= remote.updatedAt) continue;
      if (local) await tab.put({ ...remote, id: local.id });
      else await tab.add(remote as DbRow);
      applied++;
    }
  });
  return applied;
}

/** Appends new rows (e.g. from spreadsheet import) at the end of the manual order */
export async function addNewRows(t: TableName, rows: DbRow[]): Promise<number> {
  const tab = getTable(t);
  const existing = await activeRows(t);
  const base = existing.reduce((m, r) => Math.max(m, (r.order ?? 0) + 1), 0);
  const now = nowTimestamp();
  await tab.bulkAdd(
    rows.map(({ id: _id, ...r }, i) => ({ ...r, uid: newUid(), order: base + i, deleted: false, updatedAt: now }))
  );
  return rows.length;
}

/** Replaces the entire table (old rows become tombstones so sync removes them everywhere) */
export async function replaceAllRows(t: TableName, rows: DbRow[]): Promise<number> {
  const tab = getTable(t);
  const now = nowTimestamp();
  await db.transaction("rw", tab, async () => {
    await tab.toCollection().modify((r: DbRow) => {
      r.deleted = true;
      r.updatedAt = now;
    });
    for (const [i, { id: _id, ...r }] of rows.entries()) {
      const uid = typeof r.uid === "string" ? r.uid : newUid();
      const local = await tab.where("uid").equals(uid).first();
      await tab.put({ ...r, uid, order: r.order ?? i, deleted: false, updatedAt: now + 1, ...(local ? { id: local.id } : {}) });
    }
  });
  return rows.length;
}
