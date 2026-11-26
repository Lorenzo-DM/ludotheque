<script lang="ts">
  import { startSync, stopSync, syncState, savedRoom } from "../sync.svelte";
  import { newUid } from "../db";
  import { intlLocale, t } from "../i18n.svelte";
  import { toast } from "../toast.svelte";
  import Icon from "./Icon.svelte";

  let roomName = $state(savedRoom());
  const webrtcAvailable = typeof RTCPeerConnection !== "undefined" && window.isSecureContext;

  function connect(e: SubmitEvent) {
    e.preventDefault();
    const s = roomName.trim();
    if (s.length < 8) return toast(t("sync.toastMinLen"), { type: "error" });
    startSync(s).catch((err) => toast(t("sync.toastError", { message: (err as Error).message }), { type: "error" }));
  }

  function generate() {
    roomName = `room-${newUid().slice(0, 12)}`;
  }

  async function copyRoom() {
    try {
      await navigator.clipboard.writeText(roomName);
      toast(t("sync.toastCopied"), { type: "ok" });
    } catch {
      toast(t("sync.toastCopyManual"), { type: "error" });
    }
  }
</script>

<div class="mx-auto max-w-xl space-y-3">
  <section class="card space-y-3.5">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icon name="sync" class="size-4 text-indigo-500 dark:text-indigo-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">{t("sync.title")}</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      {t("sync.description")}
    </p>

    {#if !webrtcAvailable}
      <div class="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
        <Icon name="warning" class="size-4 shrink-0 text-amber-500 dark:text-amber-400 mt-0.5" />
        <span>{t("sync.httpsWarning")}</span>
      </div>
    {/if}

    <form onsubmit={connect} class="space-y-2">
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400" for="room">
        {t("sync.roomLabel")}
      </label>
      <div class="flex flex-wrap gap-2">
        <div class="relative grow basis-60">
          <input
            id="room"
            bind:value={roomName}
            disabled={syncState.active}
            placeholder={t("sync.roomPlaceholder")}
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            class="field w-full pr-8 font-mono"
          />
          {#if roomName}
            <button type="button" onclick={copyRoom} class="btn-icon absolute top-1/2 right-1 -translate-y-1/2" title={t("sync.copyRoom")}>
              <Icon name="copy" class="size-3.5" />
            </button>
          {/if}
        </div>

        {#if syncState.active}
          <button type="button" onclick={() => stopSync(true)} class="btn btn-danger">
            <span>{t("sync.disconnect")}</span>
          </button>
        {:else}
          <button type="button" onclick={generate} class="btn btn-secondary">
            <span>{t("sync.generate")}</span>
          </button>
          <button type="submit" class="btn btn-primary">
            <span>{t("sync.connect")}</span>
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
          {t("sync.statusDisconnected")}
        {:else if syncState.peers === 0}
          {t("sync.statusListening")}
        {:else}
          {syncState.peers === 1 ? t("sync.statusConnectedOne", { count: syncState.peers }) : t("sync.statusConnectedMany", { count: syncState.peers })}
        {/if}
      </span>

      {#if syncState.active && syncState.lastActivity}
        <span class="ml-auto font-mono text-[10px] text-slate-500">
          {t("sync.lastSync", { time: new Date(syncState.lastActivity).toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" }) })}
        </span>
      {/if}
    </div>

    <p class="text-[11px] text-slate-500 leading-relaxed">
      {t("sync.help")}
    </p>
  </section>
</div>
