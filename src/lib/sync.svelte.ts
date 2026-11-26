// Serverless P2P sync: Trystero (signaling via public Nostr relays,
// direct E2E-encrypted WebRTC connection between devices).
//
// Strategy: last-write-wins per row, identified by `uid` (not the local id,
// which differs on each device) and compared using `updatedAt`.
// - When a peer joins the room, we send all our rows to them.
// - Every 2s we send rows modified since the last broadcast (in batches).
// - Deletions are tombstones (`deleted: true`) so they propagate properly.
//
// The room is "secret": its name also acts as the password encrypting signaling.
import type { Room } from "trystero";
import { TABLES, getTable, mergeRows, type TableName } from "./db";

const ROOM_STORAGE_KEY = "sync-room";
const BATCH_SIZE = 100;

let room: Room | null = null;
let unsub: (() => void)[] = [];
let sendPayload: ((data: string, target?: string) => Promise<void>) | null = null;
const lastSent = new Map<TableName, number>();
let sending = false;

export const syncState = $state({
  active: false,
  peers: 0,
  room: "",
  lastActivity: 0 // epoch ms of last sent/received row
});

const isValidTable = (t: unknown): t is TableName => (TABLES as readonly unknown[]).includes(t);

async function maxUpdatedAt(tab: TableName): Promise<number> {
  const latest = await getTable(tab).orderBy("updatedAt").last();
  return latest?.updatedAt ?? 0;
}

async function sendRows(tab: TableName, opts: { all?: boolean; target?: string } = {}) {
  if (!sendPayload) return;
  const threshold = opts.all ? -1 : (lastSent.get(tab) ?? 0);
  const rows = await getTable(tab).where("updatedAt").above(threshold).toArray();
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    await sendPayload(JSON.stringify({ tab, rows: rows.slice(i, i + BATCH_SIZE) }), opts.target);
  }
  if (!opts.target) {
    const max = rows.reduce((m, r) => Math.max(m, r.updatedAt), lastSent.get(tab) ?? 0);
    lastSent.set(tab, max);
  }
  syncState.lastActivity = Date.now();
}

function updatePeers() {
  syncState.peers = room ? Object.keys(room.getPeers()).length : 0;
}

export async function startSync(roomName: string) {
  stopSync();
  localStorage.setItem(ROOM_STORAGE_KEY, roomName);
  syncState.room = roomName;

  // existing rows are sent in full when a peer joins
  for (const tab of TABLES) lastSent.set(tab, await maxUpdatedAt(tab));

  const { joinRoom } = await import("trystero"); // loaded only when sync is active
  room = joinRoom({ appId: "ludotheque-v1", password: roomName }, roomName);
  const action = room.makeAction<string>("rows-v2");
  sendPayload = (d, target) => action.send(d, target ? { target } : undefined);
  syncState.active = true;

  unsub.push(
    action.onMessage(async (data) => {
      try {
        const msg = JSON.parse(data);
        if (isValidTable(msg?.tab) && Array.isArray(msg.rows)) {
          const n = await mergeRows(msg.tab, msg.rows);
          if (n) syncState.lastActivity = Date.now();
        }
      } catch (e) {
        console.error("sync: invalid message", e);
      }
    })
  );

  unsub.push(
    room.onPeerJoin(async ({ peerId }) => {
      updatePeers();
      for (const tab of TABLES) await sendRows(tab, { all: true, target: peerId });
    })
  );

  unsub.push(room.onPeerLeave(() => updatePeers()));

  // broadcast local changes every 2s
  const t = setInterval(async () => {
    if (sending || syncState.peers === 0) return;
    sending = true;
    try {
      for (const tab of TABLES) await sendRows(tab);
    } finally {
      sending = false;
    }
  }, 2000);
  unsub.push(() => clearInterval(t));
}

/** Reconnect on app startup if a room was previously configured */
export function startSavedSync() {
  const s = localStorage.getItem(ROOM_STORAGE_KEY);
  if (s && !syncState.active) startSync(s).catch((e) => console.error("sync:", e));
}

export function stopSync(forget = false) {
  unsub.forEach((u) => u());
  unsub = [];
  room?.leave();
  room = null;
  sendPayload = null;
  lastSent.clear();
  syncState.peers = 0;
  syncState.active = false;
  if (forget) {
    localStorage.removeItem(ROOM_STORAGE_KEY);
    syncState.room = "";
  }
}

export const savedRoom = () => localStorage.getItem(ROOM_STORAGE_KEY) ?? "";
