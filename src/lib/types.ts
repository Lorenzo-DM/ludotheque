// Data schema based on the original spreadsheet columns.
// Checkboxes (Sealed, Complete, Steelbook, Gift...) are stored as booleans.
// "paid" keeps the value in euros (null = unpaid / unspecified).

/** Common fields for all rows stored in the database */
export interface BaseRow {
  id?: number; // local auto-increment key (unique per device)
  uid?: string; // global row identity used for sync and backups
  order?: number; // manual display order (drag & drop)
  deleted?: boolean; // tombstone: deletions propagate via sync
  updatedAt: number; // epoch ms, last-write-wins
}

export interface Game extends BaseRow {
  name: string;
  platform: string;
  sealed: boolean;
  complete: boolean;
  steelbook: boolean;
  gift: boolean;
  paid: number | null; // €
  purchasedAt: string | null; // ISO yyyy-mm-dd
  store?: string; // Origin/Store (Amazon, Vinted, eBay, GameStop...)
  notes: string;
}

export interface Collector extends BaseRow {
  name: string;
  purchasedAt: string | null;
  paid: number | null; // €
  sealed: boolean;
  complete: boolean;
  platform: string;
  store: string; // Origin/Store
  notes: string;
}

export interface Console extends BaseRow {
  name: string;
  purchasedAt: string | null;
  paid: number | null; // €
  boxed: boolean;
  sealed: boolean;
  store?: string; // Origin/Store
  slug: string;
  notes: string;
}

export interface WishlistItem extends BaseRow {
  name: string;
  platform: string;
  maxPrice: number | null; // €
  store?: string; // Recommended or monitored store/site
  notes: string;
}

/** Default platforms (extensible) */
export const PLATFORMS = [
  "PS5", "PS4", "PS3", "PS2", "PS1", "PSP", "PS Vita",
  "Xbox Series", "Xbox One", "Xbox 360", "Xbox",
  "Switch", "Switch 2", "Wii U", "Wii", "DS", "3DS", "GBA", "GBC", "GB",
  "PC", "Steam Deck", "Other"
] as const;

/** Suggested stores / sources */
export const SUGGESTED_STORES = [
  "Amazon",
  "eBay",
  "Vinted",
  "GameStop",
  "Flea Market",
  "Convention / Event",
  "Private / Trade",
  "Local Shop",
  "PlayStation Store",
  "Nintendo eShop",
  "Steam",
  "GOG"
] as const;
