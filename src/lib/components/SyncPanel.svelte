<script lang="ts">
  import { startSync, stopSync, syncState, savedRoom } from "../sync.svelte";
  import { newUid } from "../db";
  import { toast } from "../toast.svelte";
  import Icon from "./Icon.svelte";

  let roomName = $state(savedRoom());
  const webrtcAvailable = typeof RTCPeerConnection !== "undefined" && window.isSecureContext;

  function connect(e: SubmitEvent) {
    e.preventDefault();
    const s = roomName.trim();
    if (s.length < 8) return toast("Use a room ID of at least 8 characters", { type: "error" });
    startSync(s).catch((err) => toast(`Sync error: ${(err as Error).message}`, { type: "error" }));
  }

  function generate() {
    roomName = `room-${newUid().slice(0, 12)}`;
  }

  async function copyRoom() {
    try {
      await navigator.clipboard.writeText(roomName);
      toast("Room ID copied to clipboard", { type: "ok" });
    } catch {
      toast("Please copy manually", { type: "error" });
    }
  }
</script>

<div class="mx-auto max-w-xl space-y-3">
  <section class="card space-y-3.5">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icon name="sync" class="size-4 text-indigo-500 dark:text-indigo-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">P2P Synchronization (WebRTC)</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Direct end-to-end encrypted peer-to-peer connection between your devices (PC, phone, or tablet). No central server or account required.
    </p>

    {#if !webrtcAvailable}
      <div class="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
        <Icon name="warning" class="size-4 shrink-0 text-amber-500 dark:text-amber-400 mt-0.5" />
        <span>Sync requires HTTPS or localhost. Browsers disable WebRTC and WebCrypto over plain HTTP local IP addresses.</span>
      </div>
    {/if}

    <form onsubmit={connect} class="space-y-2">
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400" for="room">
        Shared Room Name (Secret Key)
      </label>
      <div class="flex flex-wrap gap-2">
        <div class="relative grow basis-60">
          <input
            id="room"
            bind:value={roomName}
            disabled={syncState.active}
            placeholder="e.g. ludotheque-room-9f2k"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            class="field w-full pr-8 font-mono"
          />
          {#if roomName}
            <button type="button" onclick={copyRoom} class="btn-icon absolute top-1/2 right-1 -translate-y-1/2" title="Copy room key">
              <Icon name="copy" class="size-3.5" />
            </button>
          {/if}
        </div>

        {#if syncState.active}
          <button type="button" onclick={() => stopSync(true)} class="btn btn-danger">
            <span>Disconnect</span>
          </button>
        {:else}
          <button type="button" onclick={generate} class="btn btn-secondary">
            <span>Generate</span>
          </button>
          <button type="submit" class="btn btn-primary">
            <span>Connect</span>
          </button>
        {/if}
      </div>
    </form>

    <!-- Connection status bar -->
    <div class="flex items-center gap-2.5 rounded-lg border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02] px-3 py-2 text-xs" role="status">
      <span class="relative flex size-2">
        {#if syncState.active && syncState.peers > 0}
          <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60"></span>
          <span class="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
        {:else if syncState.active}
          <span class="relative inline-flex size-2 rounded-full bg-amber-400 animate-pulse"></span>
        {:else}
          <span class="relative inline-flex size-2 rounded-full bg-slate-400 dark:bg-slate-500"></span>
        {/if}
      </span>

      <span class="text-slate-700 dark:text-slate-300 font-medium">
        {#if !syncState.active}
          Disconnected (local-only mode)
        {:else if syncState.peers === 0}
          Listening... open the same room on another device
        {:else}
          Connected to {syncState.peers} {syncState.peers === 1 ? "device" : "devices"}
        {/if}
      </span>

      {#if syncState.active && syncState.lastActivity}
        <span class="ml-auto font-mono text-[10px] text-slate-500">
          Sync {new Date(syncState.lastActivity).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
      {/if}
    </div>

    <p class="text-[11px] text-slate-500 leading-relaxed">
      Enter the exact same room name on both your PC and phone while both have the app open. Changes will sync instantly.
    </p>
  </section>
</div>
