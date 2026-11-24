// Schema dati basato sulle colonne del foglio ODS originale.
// Le checkbox (Sigillato, Completo, Steelbook, Regalo...) diventano boolean.
// "Pagato" mantiene il valore in euro (null = non pagato / da definire).

/** Campi comuni a tutte le righe salvate nel DB */
export interface RigaBase {
  id?: number; // chiave locale (auto-increment, diversa su ogni dispositivo)
  uid?: string; // identità globale della riga, usata da sync e backup
  ordine?: number; // posizione manuale (drag & drop)
  eliminato?: boolean; // tombstone: le eliminazioni si propagano via sync
  updatedAt: number; // epoch ms, last-write-wins
}

export interface Game extends RigaBase {
  nome: string;
  piattaforma: string;
  sigillato: boolean;
  completo: boolean;
  steelbook: boolean;
  regalo: boolean;
  pagato: number | null; // €
  acquistatoIl: string | null; // ISO yyyy-mm-dd
  store?: string; // Origine/Negozio (Amazon, Vinted, Subito, GameStop, eBay...)
  note: string;
}

export interface Collector extends RigaBase {
  nome: string;
  acquistataIl: string | null;
  pagata: number | null; // €
  sigillata: boolean;
  completa: boolean;
  piattaforma: string;
  store: string; // Origine/Negozio
  note: string;
}

export interface Console extends RigaBase {
  nome: string;
  acquistataIl: string | null;
  pagata: number | null; // €
  boxata: boolean;
  sigillata: boolean;
  store?: string; // Origine/Negozio
  slug: string;
  note: string;
}

export interface WishlistItem extends RigaBase {
  nome: string;
  piattaforma: string;
  prezzoMax: number | null; // €
  store?: string; // Negozio/Sito consigliato o monitorato
  note: string;
}

/** Piattaforme di partenza dal foglio "Statistiche" (estendibile) */
export const PIATTAFORME = [
  "PS5", "PS4", "PS3", "PS2", "PS1", "PSP", "PS Vita",
  "XBox Series", "XBox One", "XBox 360", "XBox",
  "Switch", "Switch 2", "Wii U", "Wii", "DS", "3DS", "GBA", "GBC", "GB",
  "PC", "Steam Deck", "Altro"
] as const;

/** Origini / Negozi frequenti suggeriti */
export const STORE_SUGGERITI = [
  "Amazon",
  "Vinted",
  "Subito.it",
  "eBay",
  "GameStop",
  "MediaWorld",
  "Unieuro",
  "Mercatino dell'usato",
  "Fiera / Evento",
  "Privato / Scambio",
  "Negozio fisico",
  "PlayStation Store",
  "Nintendo eShop",
  "Steam"
] as const;
