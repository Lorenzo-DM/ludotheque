# Ludotheque — Video Game Collection Dashboard PWA

A local-first dashboard for managing your video game collection (games, collector's editions, consoles, and wishlist) with statistics and peer-to-peer sync across devices. No backend required: all data lives in the browser's IndexedDB on each device.

## Tech Stack

- **Svelte 5 + Vite + TypeScript** (runes, fine-grained reactivity)
- **Tailwind CSS 4** for responsive UI
- **Dexie.js** — local browser database (IndexedDB) with live queries
- **Chart.js** — platform distribution and spending charts
- **vite-plugin-pwa** — installable on desktop and mobile, works offline
- **Trystero** — serverless P2P sync via WebRTC (signaling over public Nostr relays), end-to-end encrypted
- **WebCrypto** — encrypted AES-256-GCM backups with passphrase
- **SheetJS** — ODS/XLSX spreadsheet import

## Commands

```bash
bun install          # or npm install
bun run dev          # development server (localhost)
bun run build        # production build in dist/ + PWA service worker
bun run preview      # preview the production build
bun run import:ods   # convert data/collection.ods into data/import.json
```

## Getting Started

1. Run `bun run dev` and open `http://localhost:5173`.
2. Open the **Backup** tab → **Select file to import** to load a `.json`, `.gcenc`, `.ods`, or `.xlsx` file (or start adding items directly).
3. On mobile: serve the production build over HTTPS (e.g. GitHub Pages or a reverse proxy) and choose **Add to Home Screen** (iOS/Android).

## P2P Sync (Desktop ↔ Mobile)

Open the **Sync** tab → choose or generate a **secret room name** (the same on both devices) → click **Connect**.
Both devices must have the app open; changes sync directly over end-to-end encrypted WebRTC with no central server, using per-row last-write-wins (`updatedAt`).

## Backups

On iOS, the OS may evict storage for infrequently used PWAs. Export a backup regularly from the **Backup** tab (plain JSON or passphrase-encrypted `.gcenc` using AES-256-GCM).

## Project Structure

```
src/
  lib/
    types.ts        # data schema
    db.ts           # Dexie + live queries -> Svelte stores
    entities.ts     # column config for generic CRUD tables
    stats.ts        # statistics calculations
    import-ods.ts   # ODS/XLSX parser (shared with CLI script)
    crypto.ts       # encrypted export/import (PBKDF2 + AES-GCM)
    sync.svelte.ts  # Trystero P2P sync (per-row LWW)
    components/     # EntityTable (generic CRUD), Stats, Backup, SyncPanel
scripts/
  import-ods.ts     # CLI: ODS/XLSX -> data/import.json
data/               # local spreadsheets and exported JSON (gitignored)
```
