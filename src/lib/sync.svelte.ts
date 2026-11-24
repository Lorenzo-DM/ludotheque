// Sync P2P senza server: Trystero (signaling via relay Nostr pubblici,
// connessione diretta WebRTC tra dispositivi, crittata E2E).
//
// Strategia: last-write-wins per riga, identificata da `uid` (non dall'id locale,
// che è diverso su ogni dispositivo) e confrontata con `updatedAt`.
// - Quando un peer entra nella stanza, gli inviamo tutte le nostre righe.
// - Ogni 2s inviamo le righe modificate dall'ultimo invio (a lotti).
// - Le eliminazioni sono tombstone (`eliminato: true`) e quindi si propagano.
//
// La stanza è "segreta": il nome fa anche da password per cifrare il signaling.
import type { Room } from "trystero";
import { TABELLE, tabella, unisciRighe, type Tabella } from "./db";

const CHIAVE_STANZA = "sync-stanza";
const LOTTO = 100;

let room: Room | null = null;
let unsub: (() => void)[] = [];
let invia: ((dati: string, target?: string) => Promise<void>) | null = null;
const ultimoInviato = new Map<Tabella, number>();
let invioInCorso = false;

export const statoSync = $state({
  attivo: false,
  connessi: 0,
  stanza: "",
  ultimaAttivita: 0 // epoch ms dell'ultima riga ricevuta/inviata
});

const tabellaValida = (t: unknown): t is Tabella => (TABELLE as readonly unknown[]).includes(t);

async function maxUpdatedAt(tab: Tabella): Promise<number> {
  const ultima = await tabella(tab).orderBy("updatedAt").last();
  return ultima?.updatedAt ?? 0;
}

async function inviaRighe(tab: Tabella, opts: { tutte?: boolean; target?: string } = {}) {
  if (!invia) return;
  const soglia = opts.tutte ? -1 : (ultimoInviato.get(tab) ?? 0);
  const righe = await tabella(tab).where("updatedAt").above(soglia).toArray();
  if (!righe.length) return;
  for (let i = 0; i < righe.length; i += LOTTO) {
    await invia(JSON.stringify({ tab, righe: righe.slice(i, i + LOTTO) }), opts.target);
  }
  if (!opts.target) {
    const max = righe.reduce((m, r) => Math.max(m, r.updatedAt), ultimoInviato.get(tab) ?? 0);
    ultimoInviato.set(tab, max);
  }
  statoSync.ultimaAttivita = Date.now();
}

function aggiornaConnessi() {
  statoSync.connessi = room ? Object.keys(room.getPeers()).length : 0;
}

export async function avviaSync(nomeStanza: string) {
  stopSync();
  localStorage.setItem(CHIAVE_STANZA, nomeStanza);
  statoSync.stanza = nomeStanza;

  // le modifiche già presenti vengono inviate per intero all'ingresso di un peer
  for (const tab of TABELLE) ultimoInviato.set(tab, await maxUpdatedAt(tab));

  const { joinRoom } = await import("trystero"); // caricato solo se la sync è attiva
  room = joinRoom({ appId: "collezione-videoludica-v1", password: nomeStanza }, nomeStanza);
  const action = room.makeAction<string>("righe-v2");
  invia = (d, target) => action.send(d, target ? { target } : undefined);
  statoSync.attivo = true;

  unsub.push(
    action.onMessage(async (dati) => {
      try {
        const msg = JSON.parse(dati);
        if (tabellaValida(msg?.tab) && Array.isArray(msg.righe)) {
          const n = await unisciRighe(msg.tab, msg.righe);
          if (n) statoSync.ultimaAttivita = Date.now();
        }
      } catch (e) {
        console.error("sync: messaggio non valido", e);
      }
    })
  );

  unsub.push(
    room.onPeerJoin(async ({ peerId }) => {
      aggiornaConnessi();
      for (const tab of TABELLE) await inviaRighe(tab, { tutte: true, target: peerId });
    })
  );

  unsub.push(room.onPeerLeave(() => aggiornaConnessi()));

  // propaga le modifiche locali ogni 2s
  const t = setInterval(async () => {
    if (invioInCorso || statoSync.connessi === 0) return;
    invioInCorso = true;
    try {
      for (const tab of TABELLE) await inviaRighe(tab);
    } finally {
      invioInCorso = false;
    }
  }, 2000);
  unsub.push(() => clearInterval(t));
}

/** Riconnette all'avvio dell'app se una stanza era già configurata */
export function avviaSyncSalvata() {
  const s = localStorage.getItem(CHIAVE_STANZA);
  if (s && !statoSync.attivo) avviaSync(s).catch((e) => console.error("sync:", e));
}

export function stopSync(dimentica = false) {
  unsub.forEach((u) => u());
  unsub = [];
  room?.leave();
  room = null;
  invia = null;
  ultimoInviato.clear();
  statoSync.connessi = 0;
  statoSync.attivo = false;
  if (dimentica) {
    localStorage.removeItem(CHIAVE_STANZA);
    statoSync.stanza = "";
  }
}

export const stanzaSalvata = () => localStorage.getItem(CHIAVE_STANZA) ?? "";
