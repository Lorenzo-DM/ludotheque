// Field configuration for the generic CRUD table.
import { SUGGESTED_STORES } from "./types";

export type FieldType = "text" | "number" | "date" | "bool" | "select";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: readonly string[]; // for select or datalist suggestions
  width?: string;
  multiline?: boolean; // multi-line text field (textarea)
}

export interface EntityConfig {
  table: "games" | "collectors" | "consoles" | "wishlist";
  title: string;
  singular: string; // "game", "console"... for modal titles
  fields: FieldDef[];
}

export const GAMES_CFG: EntityConfig = {
  table: "games",
  title: "Games",
  singular: "game",
  fields: [
    { key: "name", label: "Name", type: "text" },
    { key: "platform", label: "Platform", type: "select" },
    { key: "store", label: "Origin / Store", type: "select", options: SUGGESTED_STORES },
    { key: "sealed", label: "Sealed", type: "bool", width: "w-20" },
    { key: "complete", label: "Complete", type: "bool", width: "w-20" },
    { key: "steelbook", label: "Steelbook", type: "bool", width: "w-20" },
    { key: "gift", label: "Gift", type: "bool", width: "w-16" },
    { key: "paid", label: "Paid €", type: "number", width: "w-24" },
    { key: "purchasedAt", label: "Purchased on", type: "date", width: "w-36" },
    { key: "notes", label: "Notes", type: "text", multiline: true }
  ]
};

export const COLLECTORS_CFG: EntityConfig = {
  table: "collectors",
  title: "Collector's Editions",
  singular: "collector's edition",
  fields: [
    { key: "name", label: "Name", type: "text" },
    { key: "platform", label: "Platform", type: "select" },
    { key: "store", label: "Origin / Store", type: "select", options: SUGGESTED_STORES },
    { key: "purchasedAt", label: "Purchased on", type: "date", width: "w-36" },
    { key: "paid", label: "Paid €", type: "number", width: "w-24" },
    { key: "sealed", label: "Sealed", type: "bool", width: "w-20" },
    { key: "complete", label: "Complete", type: "bool", width: "w-20" },
    { key: "notes", label: "Notes", type: "text", multiline: true }
  ]
};

export const CONSOLES_CFG: EntityConfig = {
  table: "consoles",
  title: "Consoles",
  singular: "console",
  fields: [
    { key: "name", label: "Name", type: "text" },
    { key: "store", label: "Origin / Store", type: "select", options: SUGGESTED_STORES },
    { key: "purchasedAt", label: "Purchased on", type: "date", width: "w-36" },
    { key: "paid", label: "Paid €", type: "number", width: "w-24" },
    { key: "boxed", label: "Boxed", type: "bool", width: "w-20" },
    { key: "sealed", label: "Sealed", type: "bool", width: "w-20" },
    { key: "slug", label: "Slug", type: "text", width: "w-28" },
    { key: "notes", label: "Notes", type: "text", multiline: true }
  ]
};

export const WISHLIST_CFG: EntityConfig = {
  table: "wishlist",
  title: "Wishlist",
  singular: "wishlist item",
  fields: [
    { key: "name", label: "Name", type: "text" },
    { key: "platform", label: "Platform", type: "select" },
    { key: "store", label: "Suggested store", type: "select", options: SUGGESTED_STORES },
    { key: "maxPrice", label: "Max price €", type: "number", width: "w-28" },
    { key: "notes", label: "Notes", type: "text", multiline: true }
  ]
};
