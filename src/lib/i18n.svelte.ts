// Reactive EN / IT internationalization persisted in localStorage
export type Locale = "en" | "it";

const LOCALE_KEY = "app-locale";

const en = {
  // Header & Navigation
  "app.badge": "Library",
  "header.switchTheme": "Switch theme ({mode})",
  "header.switchToLight": "switch to light mode",
  "header.switchToDark": "switch to dark mode",
  "header.switchThemeAria": "Switch theme",
  "header.switchLang": "Switch language (EN / IT)",
  "header.syncStatusTitle": "P2P sync status",
  "header.syncLocal": "Local",
  "header.syncWaiting": "Waiting",
  "header.syncPeer": "{count} peer",
  "header.syncPeers": "{count} peers",
  "nav.aria": "Application sections",
  "nav.games": "Games",
  "nav.collectors": "Collectors",
  "nav.consoles": "Consoles",
  "nav.wishlist": "Wishlist",
  "nav.stats": "Stats",
  "nav.sync": "Sync",
  "nav.backup": "Backup",

  // Backup Reminder & Footer
  "reminder.text": "No recent backup. Remember to export a local copy of your data.",
  "reminder.export": "Export",
  "reminder.dismiss": "Dismiss reminder",
  "stats.loading": "Loading statistics...",
  "footer.pwa": "Local-first PWA",
  "footer.db": "Local IndexedDB",
  "footer.sync": "E2E WebRTC P2P Sync",

  // Entities & Fields
  "entity.games.title": "Games",
  "entity.games.new": "New game",
  "entity.games.edit": "Edit game",
  "entity.collectors.title": "Collector's Editions",
  "entity.collectors.new": "New collector's edition",
  "entity.collectors.edit": "Edit collector's edition",
  "entity.consoles.title": "Consoles",
  "entity.consoles.new": "New console",
  "entity.consoles.edit": "Edit console",
  "entity.wishlist.title": "Wishlist",
  "entity.wishlist.new": "New wishlist item",
  "entity.wishlist.edit": "Edit wishlist item",

  "field.name": "Name",
  "field.platform": "Platform",
  "field.store": "Origin / Store",
  "field.storeWishlist": "Suggested store",
  "field.sealed": "Sealed",
  "field.complete": "Complete",
  "field.steelbook": "Steelbook",
  "field.gift": "Gift",
  "field.boxed": "Boxed",
  "field.paid": "Paid €",
  "field.maxPrice": "Max price €",
  "field.purchasedAt": "Purchased on",
  "field.slug": "Slug",
  "field.notes": "Notes",

  // EntityTable
  "common.yes": "Yes",
  "common.no": "No",
  "common.new": "New",
  "common.edit": "Edit",
  "common.delete": "Delete",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.close": "Close",
  "common.undo": "Undo",
  "common.options": "Options",
  "table.searchPlaceholder": "Search list...",
  "table.allPlatforms": "All platforms",
  "table.manualOrder": "Manual order",
  "table.sortAsc": "{label} (Ascending)",
  "table.sortDesc": "{label} (Descending)",
  "table.loading": "Loading items...",
  "table.emptyTitle": "No items in {title}",
  "table.emptyHint": "Add a new item or import your archive from the Backup tab.",
  "table.noResults": "No results match the selected filters.",
  "table.resetFilters": "Reset filters",
  "table.dragToReorder": "Drag to reorder",
  "table.markPurchased": "Mark as purchased",
  "table.moveToGames": "Move to Games",
  "table.moveUp": "Move up",
  "table.moveDown": "Move down",
  "table.totalSpent": "Total spent ({count})",
  "table.totalItems": "Total ({count} items)",
  "table.storePlaceholder": "e.g. Amazon, eBay, Vinted...",
  "table.selectPlaceholder": "Select or type...",
  "toast.updated": "\"{name}\" updated",
  "toast.added": "\"{name}\" added",
  "toast.deleted": "\"{name}\" deleted",
  "toast.movedToGames": "\"{name}\" moved to Games",
  "toast.dismiss": "Dismiss notification",

  // Stats
  "stats.title": "Statistics & Metrics",
  "stats.kpi.games": "Games",
  "stats.kpi.collectors": "Collectors",
  "stats.kpi.consoles": "Consoles",
  "stats.kpi.totalSpent": "Total Spent",
  "stats.kpi.avgPrice": "Avg Price",
  "stats.kpi.avgPriceNote": "across priced items",
  "stats.kpi.sealed": "Sealed",
  "stats.kpi.complete": "Complete",
  "stats.kpi.steelbooks": "Steelbooks",
  "stats.kpi.gifts": "Gifts",
  "stats.kpi.wishlist": "Wishlist",
  "stats.kpi.wishlistBudget": "budget {amount}",
  "stats.empty": "No data recorded yet. Add games or import from Backup to view charts.",
  "stats.chart.titlesByPlatform": "Titles by platform",
  "stats.chart.titlesByPlatformAria": "Titles by platform chart",
  "stats.chart.spendingByPlatform": "Game spending by platform",
  "stats.chart.spendingByPlatformAria": "Game spending by platform chart",
  "stats.chart.spendingByYear": "Spending by purchase year",
  "stats.chart.spendingByYearAria": "Spending by year chart",
  "stats.chart.titles": "Titles",
  "stats.summary.title": "Platform Summary",
  "stats.summary.platform": "Platform",
  "stats.summary.titles": "Titles",
  "stats.summary.totalSpent": "Total Spent",
  "stats.summary.avgPrice": "Avg Price",

  // Sync
  "sync.title": "P2P Synchronization (WebRTC)",
  "sync.description": "Direct end-to-end encrypted peer-to-peer connection between your devices (PC, phone, or tablet). No central server or account required.",
  "sync.httpsWarning": "Sync requires HTTPS or localhost. Browsers disable WebRTC and WebCrypto over plain HTTP local IP addresses.",
  "sync.roomLabel": "Shared Room Name (Secret Key)",
  "sync.roomPlaceholder": "e.g. ludotheque-room-9f2k",
  "sync.copyRoom": "Copy room key",
  "sync.disconnect": "Disconnect",
  "sync.generate": "Generate",
  "sync.connect": "Connect",
  "sync.statusDisconnected": "Disconnected (local-only mode)",
  "sync.statusListening": "Listening... open the same room on another device",
  "sync.statusConnectedOne": "Connected to {count} device",
  "sync.statusConnectedMany": "Connected to {count} devices",
  "sync.lastSync": "Sync {time}",
  "sync.help": "Enter the exact same room name on both your PC and phone while both have the app open. Changes will sync instantly.",
  "sync.toastMinLen": "Use a room ID of at least 8 characters",
  "sync.toastError": "Sync error: {message}",
  "sync.toastCopied": "Room ID copied to clipboard",
  "sync.toastCopyManual": "Please copy manually",

  // Backup
  "backup.exportTitle": "Export Local Backup",
  "backup.exportDescPrefix": "Create a full copy of your local database (plain JSON or encrypted with",
  "backup.exportDescSuffix": ").",
  "backup.lastBackup": "Last backup:",
  "backup.recommended": "Recommended",
  "backup.passphraseLabel": "Encryption passphrase (optional)",
  "backup.passphrasePlaceholder": "Leave blank for plain JSON...",
  "backup.passphraseHttps": "Encryption requires HTTPS",
  "backup.exportBtn": "Export archive",
  "backup.importTitle": "Import Archive",
  "backup.importDesc1": "Supports spreadsheets (",
  "backup.importDesc2": "), ",
  "backup.importDesc3": " backups, or encrypted ",
  "backup.importDesc4": " archives.",
  "backup.modeMergeTitle": "Merge into database",
  "backup.modeMergeDesc": "Adds missing items and updates only records with newer changes.",
  "backup.modeReplaceTitle": "Replace entire archive",
  "backup.modeReplaceDesc": "Removes current records and overwrites everything with the file contents.",
  "backup.selectFile": "Select file to import",
  "backup.confirmReplace": "Warning: this will replace all local data and propagate to connected devices. Continue?",
  "backup.statusExportEncrypted": "Encrypted backup exported successfully.",
  "backup.statusExportJson": "JSON backup exported.",
  "backup.toastExported": "Backup exported",
  "backup.statusExportError": "Export error: {message}",
  "backup.statusNeedPassphrase": "Enter the passphrase used to encrypt this file.",
  "backup.statusWrongPassphrase": "Incorrect passphrase or corrupted file.",
  "backup.statusImported": "Imported: {summary}.",
  "backup.statusNoNewData": "No new data found in file.",
  "backup.toastImported": "Import completed",
  "backup.statusError": "Error: {message}",

  // Relative time
  "time.never": "never",
  "time.today": "today",
  "time.yesterday": "yesterday",
  "time.daysAgo": "{days} days ago"
} as const;

export type TranslationKey = keyof typeof en;

const it: Record<TranslationKey, string> = {
  // Header & Navigation
  "app.badge": "Libreria",
  "header.switchTheme": "Cambia tema ({mode})",
  "header.switchToLight": "passa alla modalità chiara",
  "header.switchToDark": "passa alla modalità scura",
  "header.switchThemeAria": "Cambia tema",
  "header.switchLang": "Cambia lingua (IT / EN)",
  "header.syncStatusTitle": "Stato sincronizzazione P2P",
  "header.syncLocal": "Locale",
  "header.syncWaiting": "In attesa",
  "header.syncPeer": "{count} peer",
  "header.syncPeers": "{count} peer",
  "nav.aria": "Sezioni dell'applicazione",
  "nav.games": "Giochi",
  "nav.collectors": "Collector's",
  "nav.consoles": "Console",
  "nav.wishlist": "Wishlist",
  "nav.stats": "Statistiche",
  "nav.sync": "Sync",
  "nav.backup": "Backup",

  // Backup Reminder & Footer
  "reminder.text": "Nessun backup recente. Ricordati di esportare una copia locale dei tuoi dati.",
  "reminder.export": "Esporta",
  "reminder.dismiss": "Chiudi promemoria",
  "stats.loading": "Caricamento statistiche...",
  "footer.pwa": "PWA Local-first",
  "footer.db": "IndexedDB locale",
  "footer.sync": "Sync P2P WebRTC E2E",

  // Entities & Fields
  "entity.games.title": "Giochi",
  "entity.games.new": "Nuovo gioco",
  "entity.games.edit": "Modifica gioco",
  "entity.collectors.title": "Collector's Edition",
  "entity.collectors.new": "Nuova collector's edition",
  "entity.collectors.edit": "Modifica collector's edition",
  "entity.consoles.title": "Console",
  "entity.consoles.new": "Nuova console",
  "entity.consoles.edit": "Modifica console",
  "entity.wishlist.title": "Wishlist",
  "entity.wishlist.new": "Nuovo elemento wishlist",
  "entity.wishlist.edit": "Modifica elemento wishlist",

  "field.name": "Nome",
  "field.platform": "Piattaforma",
  "field.store": "Origine / Negozio",
  "field.storeWishlist": "Negozio consigliato",
  "field.sealed": "Sigillato",
  "field.complete": "Completo",
  "field.steelbook": "Steelbook",
  "field.gift": "Regalo",
  "field.boxed": "Boxata",
  "field.paid": "Pagato €",
  "field.maxPrice": "Prezzo max €",
  "field.purchasedAt": "Acquistato il",
  "field.slug": "Slug",
  "field.notes": "Note",

  // EntityTable
  "common.yes": "Sì",
  "common.no": "No",
  "common.new": "Nuovo",
  "common.edit": "Modifica",
  "common.delete": "Elimina",
  "common.cancel": "Annulla",
  "common.save": "Salva",
  "common.close": "Chiudi",
  "common.undo": "Annulla",
  "common.options": "Opzioni",
  "table.searchPlaceholder": "Cerca nell'elenco...",
  "table.allPlatforms": "Tutte le piattaforme",
  "table.manualOrder": "Ordine manuale",
  "table.sortAsc": "{label} (Crescente)",
  "table.sortDesc": "{label} (Decrescente)",
  "table.loading": "Caricamento elementi...",
  "table.emptyTitle": "Nessun elemento in {title}",
  "table.emptyHint": "Aggiungi un nuovo elemento oppure importa il tuo archivio dalla scheda Backup.",
  "table.noResults": "Nessun risultato corrisponde ai filtri selezionati.",
  "table.resetFilters": "Reimposta filtri",
  "table.dragToReorder": "Trascina per riordinare",
  "table.markPurchased": "Segna come acquistato",
  "table.moveToGames": "Sposta in Giochi",
  "table.moveUp": "Sposta su",
  "table.moveDown": "Sposta giù",
  "table.totalSpent": "Totale speso ({count})",
  "table.totalItems": "Totale ({count} elementi)",
  "table.storePlaceholder": "es. Amazon, eBay, Vinted...",
  "table.selectPlaceholder": "Seleziona o scrivi...",
  "toast.updated": "\"{name}\" aggiornato",
  "toast.added": "\"{name}\" aggiunto",
  "toast.deleted": "\"{name}\" eliminato",
  "toast.movedToGames": "\"{name}\" spostato in Giochi",
  "toast.dismiss": "Chiudi notifica",

  // Stats
  "stats.title": "Statistiche e Metriche",
  "stats.kpi.games": "Giochi",
  "stats.kpi.collectors": "Collector's",
  "stats.kpi.consoles": "Console",
  "stats.kpi.totalSpent": "Totale Speso",
  "stats.kpi.avgPrice": "Prezzo Medio",
  "stats.kpi.avgPriceNote": "su articoli con prezzo",
  "stats.kpi.sealed": "Sigillati",
  "stats.kpi.complete": "Completi",
  "stats.kpi.steelbooks": "Steelbook",
  "stats.kpi.gifts": "Regali",
  "stats.kpi.wishlist": "Wishlist",
  "stats.kpi.wishlistBudget": "budget {amount}",
  "stats.empty": "Nessun dato registrato. Aggiungi dei giochi o importa da Backup per vedere i grafici.",
  "stats.chart.titlesByPlatform": "Titoli per piattaforma",
  "stats.chart.titlesByPlatformAria": "Grafico titoli per piattaforma",
  "stats.chart.spendingByPlatform": "Spesa giochi per piattaforma",
  "stats.chart.spendingByPlatformAria": "Grafico spesa giochi per piattaforma",
  "stats.chart.spendingByYear": "Spesa per anno di acquisto",
  "stats.chart.spendingByYearAria": "Grafico spesa per anno di acquisto",
  "stats.chart.titles": "Titoli",
  "stats.summary.title": "Riepilogo Piattaforme",
  "stats.summary.platform": "Piattaforma",
  "stats.summary.titles": "Titoli",
  "stats.summary.totalSpent": "Totale Speso",
  "stats.summary.avgPrice": "Prezzo Medio",

  // Sync
  "sync.title": "Sincronizzazione P2P (WebRTC)",
  "sync.description": "Connessione peer-to-peer diretta cifrata end-to-end tra i tuoi dispositivi (PC, smartphone o tablet). Nessun server centrale o account richiesto.",
  "sync.httpsWarning": "La sincronizzazione richiede HTTPS o localhost. I browser disabilitano WebRTC e WebCrypto su indirizzi IP locali in HTTP.",
  "sync.roomLabel": "Nome Stanza Condivisa (Chiave Segreta)",
  "sync.roomPlaceholder": "es. ludotheque-room-9f2k",
  "sync.copyRoom": "Copia chiave stanza",
  "sync.disconnect": "Disconnetti",
  "sync.generate": "Genera",
  "sync.connect": "Connetti",
  "sync.statusDisconnected": "Disconnesso (solo locale)",
  "sync.statusListening": "In ascolto... apri la stessa stanza su un altro dispositivo",
  "sync.statusConnectedOne": "Connesso a {count} dispositivo",
  "sync.statusConnectedMany": "Connesso a {count} dispositivi",
  "sync.lastSync": "Sync {time}",
  "sync.help": "Inserisci esattamente lo stesso nome stanza sia su PC che su telefono tenendo l'app aperta su entrambi. Le modifiche si sincronizzeranno all'istante.",
  "sync.toastMinLen": "Usa un ID stanza di almeno 8 caratteri",
  "sync.toastError": "Errore sync: {message}",
  "sync.toastCopied": "ID stanza copiato negli appunti",
  "sync.toastCopyManual": "Copia manualmente l'ID stanza",

  // Backup
  "backup.exportTitle": "Esporta Backup Locale",
  "backup.exportDescPrefix": "Crea una copia completa del database locale (JSON in chiaro oppure cifrato con",
  "backup.exportDescSuffix": ").",
  "backup.lastBackup": "Ultimo backup:",
  "backup.recommended": "Consigliato",
  "backup.passphraseLabel": "Passphrase di cifratura (opzionale)",
  "backup.passphrasePlaceholder": "Lascia vuoto per JSON in chiaro...",
  "backup.passphraseHttps": "La cifratura richiede HTTPS",
  "backup.exportBtn": "Esporta archivio",
  "backup.importTitle": "Importa Archivio",
  "backup.importDesc1": "Supporta fogli di calcolo (",
  "backup.importDesc2": "), backup ",
  "backup.importDesc3": " o archivi cifrati ",
  "backup.importDesc4": ".",
  "backup.modeMergeTitle": "Unisci al database",
  "backup.modeMergeDesc": "Aggiunge gli elementi mancanti e aggiorna solo i record con modifiche più recenti.",
  "backup.modeReplaceTitle": "Sostituisci intero archivio",
  "backup.modeReplaceDesc": "Rimuove i record attuali e sovrascrive tutto con il contenuto del file.",
  "backup.selectFile": "Seleziona file da importare",
  "backup.confirmReplace": "Attenzione: questo sostituirà tutti i dati locali e si propagherà ai dispositivi connessi. Continuare?",
  "backup.statusExportEncrypted": "Backup cifrato esportato con successo.",
  "backup.statusExportJson": "Backup JSON esportato.",
  "backup.toastExported": "Backup esportato",
  "backup.statusExportError": "Errore esportazione: {message}",
  "backup.statusNeedPassphrase": "Inserisci la passphrase usata per cifrare questo file.",
  "backup.statusWrongPassphrase": "Passphrase errata o file corrotto.",
  "backup.statusImported": "Importati: {summary}.",
  "backup.statusNoNewData": "Nessun nuovo dato trovato nel file.",
  "backup.toastImported": "Importazione completata",
  "backup.statusError": "Errore: {message}",

  // Relative time
  "time.never": "mai",
  "time.today": "oggi",
  "time.yesterday": "ieri",
  "time.daysAgo": "{days} giorni fa"
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = { en, it };

function getInitialLocale(): Locale {
  if (typeof localStorage !== "undefined") {
    const saved = localStorage.getItem(LOCALE_KEY);
    if (saved === "en" || saved === "it") return saved;
  }
  if (typeof navigator !== "undefined") {
    const lang = navigator.language?.toLowerCase() ?? "";
    if (lang.startsWith("it")) return "it";
  }
  return "en";
}

export const currentLocale = $state({
  value: getInitialLocale() as Locale
});

function syncDocumentLang() {
  if (typeof document !== "undefined") {
    document.documentElement.lang = currentLocale.value;
  }
}

export function setLocale(locale: Locale) {
  currentLocale.value = locale;
  localStorage.setItem(LOCALE_KEY, locale);
  syncDocumentLang();
}

export function toggleLocale() {
  setLocale(currentLocale.value === "it" ? "en" : "it");
}

export function initLocale() {
  syncDocumentLang();
}

export function intlLocale(): string {
  return currentLocale.value === "it" ? "it-IT" : "en-US";
}

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  let str: string = dictionaries[currentLocale.value][key] ?? en[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
