// Configurazione dei campi per la tabella CRUD generica.
import { STORE_SUGGERITI } from "./types";

export type FieldType = "text" | "number" | "date" | "bool" | "select";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: readonly string[]; // per select o suggerimenti datalist
  width?: string;
  lungo?: boolean; // campo di testo su più righe (textarea)
}

export interface EntityConfig {
  tabella: "giochi" | "collector" | "console" | "wishlist";
  titolo: string;
  singolare: string; // "gioco", "console"... per i titoli del form
  fields: FieldDef[];
}

export const GIOCHI_CFG: EntityConfig = {
  tabella: "giochi",
  titolo: "Giochi",
  singolare: "gioco",
  fields: [
    { key: "nome", label: "Nome", type: "text" },
    { key: "piattaforma", label: "Piattaforma", type: "select" },
    { key: "store", label: "Origine / Negozio", type: "select", options: STORE_SUGGERITI },
    { key: "sigillato", label: "Sigillato", type: "bool", width: "w-20" },
    { key: "completo", label: "Completo", type: "bool", width: "w-20" },
    { key: "steelbook", label: "Steelbook", type: "bool", width: "w-20" },
    { key: "regalo", label: "Regalo", type: "bool", width: "w-16" },
    { key: "pagato", label: "Pagato €", type: "number", width: "w-24" },
    { key: "acquistatoIl", label: "Acquistato il", type: "date", width: "w-36" },
    { key: "note", label: "Note", type: "text", lungo: true }
  ]
};

export const COLLECTOR_CFG: EntityConfig = {
  tabella: "collector",
  titolo: "Collector",
  singolare: "collector",
  fields: [
    { key: "nome", label: "Nome", type: "text" },
    { key: "piattaforma", label: "Piattaforma", type: "select" },
    { key: "store", label: "Origine / Negozio", type: "select", options: STORE_SUGGERITI },
    { key: "acquistataIl", label: "Acquistata il", type: "date", width: "w-36" },
    { key: "pagata", label: "Pagata €", type: "number", width: "w-24" },
    { key: "sigillata", label: "Sigillata", type: "bool", width: "w-20" },
    { key: "completa", label: "Completa", type: "bool", width: "w-20" },
    { key: "note", label: "Note", type: "text", lungo: true }
  ]
};

export const CONSOLE_CFG: EntityConfig = {
  tabella: "console",
  titolo: "Console",
  singolare: "console",
  fields: [
    { key: "nome", label: "Nome", type: "text" },
    { key: "store", label: "Origine / Negozio", type: "select", options: STORE_SUGGERITI },
    { key: "acquistataIl", label: "Acquistata il", type: "date", width: "w-36" },
    { key: "pagata", label: "Pagata €", type: "number", width: "w-24" },
    { key: "boxata", label: "Boxata", type: "bool", width: "w-20" },
    { key: "sigillata", label: "Sigillata", type: "bool", width: "w-20" },
    { key: "slug", label: "Slug", type: "text", width: "w-28" },
    { key: "note", label: "Note", type: "text", lungo: true }
  ]
};

export const WISHLIST_CFG: EntityConfig = {
  tabella: "wishlist",
  titolo: "Wishlist",
  singolare: "desiderio",
  fields: [
    { key: "nome", label: "Nome", type: "text" },
    { key: "piattaforma", label: "Piattaforma", type: "select" },
    { key: "store", label: "Origine consigliata", type: "select", options: STORE_SUGGERITI },
    { key: "prezzoMax", label: "Prezzo max €", type: "number", width: "w-28" },
    { key: "note", label: "Note", type: "text", lungo: true }
  ]
};
