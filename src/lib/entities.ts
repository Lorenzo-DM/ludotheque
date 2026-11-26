// Field configuration for the generic CRUD table.
import { SUGGESTED_STORES } from "./types";
import type { TranslationKey } from "./i18n.svelte";

export type FieldType = "text" | "number" | "date" | "bool" | "select";

export interface FieldDef {
  key: string;
  labelKey: TranslationKey;
  type: FieldType;
  options?: readonly string[]; // for select or datalist suggestions
  width?: string;
  multiline?: boolean; // multi-line text field (textarea)
}

export interface EntityConfig {
  table: "games" | "collectors" | "consoles" | "wishlist";
  titleKey: TranslationKey;
  newTitleKey: TranslationKey;
  editTitleKey: TranslationKey;
  fields: FieldDef[];
}

export const GAMES_CFG: EntityConfig = {
  table: "games",
  titleKey: "entity.games.title",
  newTitleKey: "entity.games.new",
  editTitleKey: "entity.games.edit",
  fields: [
    { key: "name", labelKey: "field.name", type: "text" },
    { key: "platform", labelKey: "field.platform", type: "select" },
    { key: "store", labelKey: "field.store", type: "select", options: SUGGESTED_STORES },
    { key: "sealed", labelKey: "field.sealed", type: "bool", width: "w-20" },
    { key: "complete", labelKey: "field.complete", type: "bool", width: "w-20" },
    { key: "steelbook", labelKey: "field.steelbook", type: "bool", width: "w-20" },
    { key: "gift", labelKey: "field.gift", type: "bool", width: "w-16" },
    { key: "paid", labelKey: "field.paid", type: "number", width: "w-24" },
    { key: "purchasedAt", labelKey: "field.purchasedAt", type: "date", width: "w-36" },
    { key: "notes", labelKey: "field.notes", type: "text", multiline: true }
  ]
};

export const COLLECTORS_CFG: EntityConfig = {
  table: "collectors",
  titleKey: "entity.collectors.title",
  newTitleKey: "entity.collectors.new",
  editTitleKey: "entity.collectors.edit",
  fields: [
    { key: "name", labelKey: "field.name", type: "text" },
    { key: "platform", labelKey: "field.platform", type: "select" },
    { key: "store", labelKey: "field.store", type: "select", options: SUGGESTED_STORES },
    { key: "purchasedAt", labelKey: "field.purchasedAt", type: "date", width: "w-36" },
    { key: "paid", labelKey: "field.paid", type: "number", width: "w-24" },
    { key: "sealed", labelKey: "field.sealed", type: "bool", width: "w-20" },
    { key: "complete", labelKey: "field.complete", type: "bool", width: "w-20" },
    { key: "notes", labelKey: "field.notes", type: "text", multiline: true }
  ]
};

export const CONSOLES_CFG: EntityConfig = {
  table: "consoles",
  titleKey: "entity.consoles.title",
  newTitleKey: "entity.consoles.new",
  editTitleKey: "entity.consoles.edit",
  fields: [
    { key: "name", labelKey: "field.name", type: "text" },
    { key: "store", labelKey: "field.store", type: "select", options: SUGGESTED_STORES },
    { key: "purchasedAt", labelKey: "field.purchasedAt", type: "date", width: "w-36" },
    { key: "paid", labelKey: "field.paid", type: "number", width: "w-24" },
    { key: "boxed", labelKey: "field.boxed", type: "bool", width: "w-20" },
    { key: "sealed", labelKey: "field.sealed", type: "bool", width: "w-20" },
    { key: "slug", labelKey: "field.slug", type: "text", width: "w-28" },
    { key: "notes", labelKey: "field.notes", type: "text", multiline: true }
  ]
};

export const WISHLIST_CFG: EntityConfig = {
  table: "wishlist",
  titleKey: "entity.wishlist.title",
  newTitleKey: "entity.wishlist.new",
  editTitleKey: "entity.wishlist.edit",
  fields: [
    { key: "name", labelKey: "field.name", type: "text" },
    { key: "platform", labelKey: "field.platform", type: "select" },
    { key: "store", labelKey: "field.storeWishlist", type: "select", options: SUGGESTED_STORES },
    { key: "maxPrice", labelKey: "field.maxPrice", type: "number", width: "w-28" },
    { key: "notes", labelKey: "field.notes", type: "text", multiline: true }
  ]
};
