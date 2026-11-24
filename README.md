# Collezione Videoludica — Dashboard PWA

Dashboard local-first per gestire la collezione di videogiochi (giochi, collector, console, wishlist) con statistiche e sync P2P tra dispositivi. Nessun server: i dati vivono nel browser (IndexedDB) di ogni dispositivo.

## Stack

- **Svelte 5 + Vite + TypeScript** (runes, reattività fine)
- **Tailwind CSS 4** per la UI responsive
- **Dexie.js** — database locale nel browser (IndexedDB) con live queries
- **Chart.js** — grafici distribuzione/spesa per piattaforma
- **vite-plugin-pwa** — installabile su PC e telefono, funziona offline
- **Trystero** — sync P2P via WebRTC (signaling su relay Nostr pubblici), crittata E2E
- **WebCrypto** — backup cifrato AES-256-GCM con passphrase
- **SheetJS** — import del vecchio foglio ODS/XLSX

## Comandi

```bash
bun install          # o npm install
bun run dev          # server di sviluppo (localhost)
bun run build        # build di produzione in dist/ + service worker PWA
bun run preview      # anteprima della build
bun run import:ods   # converte data/*.ods in data/import.json per l'app
```

## Primo avvio

1. `bun run dev` → apri `http://localhost:5173`
2. Tab **Backup** → "Importa" → seleziona `data/import.json` (generato dal foglio ODS) oppure direttamente il file `.ods`
3. Su telefono: servi la build di produzione (es. `bun run preview --host`) e apri l'IP locale dal telefono → "Aggiungi a Home" (iOS/Android)

## Sync P2P (PC ↔ telefono)

Tab **Sync** → scegli un **nome stanza segreto** (lo stesso su entrambi i dispositivi) → Connetti.
Entrambi i dispositivi devono avere l'app aperta; le modifiche si propagano via WebRTC diretto, senza server e in E2E. Ultima-scrittura-vince per singola riga (`updatedAt`).

## Backup

Su iOS il sistema può svuotare i dati delle PWA poco usate: fai regolarmente un backup dalla tab **Backup** (JSON in chiaro o `.gcenc` cifrato AES-256-GCM con passphrase — il file è illeggibile senza la chiave).

## Struttura

```
src/
  lib/
    types.ts        # schema dati (da colonne del foglio ODS)
    db.ts           # Dexie + live queries -> Svelte store
    entities.ts     # config colonne per le tabelle CRUD
    stats.ts        # calcoli statistiche
    import-ods.ts   # parser ODS/XLSX (condiviso con lo script CLI)
    crypto.ts       # export/import cifrato (PBKDF2 + AES-GCM)
    sync.svelte.ts  # sync P2P Trystero (LWW per riga)
    components/     # EntityTable (CRUD generico), Stats, Backup, SyncPanel
scripts/
  import-ods.ts     # CLI: ODS -> data/import.json
data/               # foglio originale + JSON importato
```
