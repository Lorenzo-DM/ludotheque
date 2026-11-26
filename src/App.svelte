<script lang="ts">
  import { onMount } from "svelte";
  import EntityTable from "./lib/components/EntityTable.svelte";
  import Backup from "./lib/components/Backup.svelte";
  import SyncPanel from "./lib/components/SyncPanel.svelte";
  import Toaster from "./lib/components/Toaster.svelte";
  import Icon, { type IconName } from "./lib/components/Icon.svelte";
  import { GAMES_CFG, COLLECTORS_CFG, CONSOLES_CFG, WISHLIST_CFG } from "./lib/entities";
  import { syncState, startSavedSync } from "./lib/sync.svelte";
  import { isBackupOverdue } from "./lib/backup-info.svelte";
  import { currentTheme, toggleTheme, initTheme } from "./lib/theme.svelte";
  import { db, live } from "./lib/db";

  const tabs: { id: "games" | "collectors" | "consoles" | "wishlist" | "stats" | "sync" | "backup"; label: string; icon: IconName }[] = [
    { id: "games", label: "Games", icon: "games" },
    { id: "collectors", label: "Collectors", icon: "collectors" },
    { id: "consoles", label: "Consoles", icon: "consoles" },
    { id: "wishlist", label: "Wishlist", icon: "wishlist" },
    { id: "stats", label: "Stats", icon: "stats" },
    { id: "sync", label: "Sync", icon: "sync" },
    { id: "backup", label: "Backup", icon: "backup" }
  ];
  type Tab = (typeof tabs)[number]["id"];

  const fromHash = (): Tab => {
    const h = location.hash.slice(1);
    return tabs.some((t) => t.id === h) ? (h as Tab) : "games";
  };
  let tab: Tab = $state(fromHash());

  $effect(() => {
    const t = tabs.find((x) => x.id === tab);
    document.title = `${t?.label} — Ludotheque`;
  });

  const counts = live(async () => ({
    games: await db.games.filter((g) => !g.deleted).count(),
    collectors: await db.collectors.filter((c) => !c.deleted).count(),
    consoles: await db.consoles.filter((c) => !c.deleted).count(),
    wishlist: await db.wishlist.filter((w) => !w.deleted).count()
  }));

  const hasData = $derived(($counts?.games ?? 0) + ($counts?.collectors ?? 0) + ($counts?.consoles ?? 0) > 0);
  let reminderDismissed = $state(sessionStorage.getItem("backup-reminder") === "1");
  const showReminder = $derived(hasData && isBackupOverdue() && !reminderDismissed && tab !== "backup");

  onMount(() => {
    initTheme();
    const update = () => (tab = fromHash());
    addEventListener("hashchange", update);
    startSavedSync();
    return () => removeEventListener("hashchange", update);
  });
</script>

<div class="mx-auto min-h-dvh max-w-6xl px-3 sm:px-6 pt-3 sm:pt-5 pb-20">
  <!-- Glassmorphism Top Bar -->
  <header class="mb-4 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.06] pb-3.5">
    <div class="flex items-center gap-2.5">
      <div class="grid size-8 place-items-center rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-500 dark:text-indigo-400 shadow-sm shadow-indigo-500/10">
        <Icon name="games" class="size-4" />
      </div>
      <div>
        <h1 class="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <span>Ludotheque</span>
          <span class="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">Library</span>
        </h1>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <!-- Light / Dark Theme Toggle -->
      <button
        type="button"
        onclick={toggleTheme}
        class="btn-icon"
        title="Switch theme ({currentTheme.effective === 'dark' ? 'switch to light mode' : 'switch to dark mode'})"
        aria-label="Switch theme"
      >
        <Icon name={currentTheme.effective === "dark" ? "sun" : "moon"} class="size-4 text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition" />
      </button>

      <!-- Sync Indicator -->
      <a
        href="#sync"
        class="group flex items-center gap-2 rounded-full px-2.5 py-1 text-xs transition glass-panel-subtle hover:border-black/20 dark:hover:border-white/20"
        title="P2P sync status"
      >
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
        <span class="text-[11px] font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white">
          {#if !syncState.active}
            Local
          {:else if syncState.peers === 0}
            Waiting
          {:else}
            {syncState.peers} {syncState.peers === 1 ? "peer" : "peers"}
          {/if}
        </span>
      </a>
    </div>
  </header>

  <!-- Sticky Glassmorphic Navigation Bar -->
  <nav class="sticky top-2 z-30 mb-5 rounded-xl p-1 glass-panel" aria-label="Application sections">
    <ul class="flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {#each tabs as t (t.id)}
        <li>
          <a
            href="#{t.id}"
            aria-current={tab === t.id ? "page" : undefined}
            class="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150
              {tab === t.id
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'}"
          >
            <Icon name={t.icon} class="size-3.5 {tab === t.id ? 'text-white' : 'text-slate-400'}" />
            <span>{t.label}</span>
            {#if $counts && t.id in $counts}
              <span class="ml-0.5 rounded px-1 py-0.2 text-[10px] tabular-nums font-semibold
                {tab === t.id ? 'bg-indigo-700/80 text-white' : 'bg-black/[0.05] dark:bg-white/[0.06] text-slate-600 dark:text-slate-400'}">
                {$counts[t.id as keyof typeof $counts]}
              </span>
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <!-- Backup Reminder -->
  {#if showReminder}
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 glass-panel border-amber-500/20 bg-amber-500/[0.05] text-xs text-amber-800 dark:text-amber-200">
      <div class="flex items-center gap-2.5">
        <Icon name="warning" class="size-4 shrink-0 text-amber-500 dark:text-amber-400" />
        <span>No recent backup. Remember to export a local copy of your data.</span>
      </div>
      <div class="flex items-center gap-2 ml-auto">
        <a href="#backup" class="font-semibold text-amber-700 dark:text-amber-300 underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-100">Export</a>
        <button type="button" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-2" aria-label="Dismiss reminder" onclick={() => { reminderDismissed = true; sessionStorage.setItem("backup-reminder", "1"); }}>
          <Icon name="close" class="size-3.5" />
        </button>
      </div>
    </div>
  {/if}

  <main>
    {#if tab === "games"}<EntityTable config={GAMES_CFG} />
    {:else if tab === "collectors"}<EntityTable config={COLLECTORS_CFG} />
    {:else if tab === "consoles"}<EntityTable config={CONSOLES_CFG} />
    {:else if tab === "wishlist"}<EntityTable config={WISHLIST_CFG} />
    {:else if tab === "stats"}
      {#await import("./lib/components/Stats.svelte")}
        <div class="card py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <Icon name="dot" class="size-4 animate-spin text-indigo-400" />
          <span>Loading statistics...</span>
        </div>
      {:then m}
        <m.default />
      {/await}
    {:else if tab === "sync"}<SyncPanel />
    {:else if tab === "backup"}<Backup />
    {/if}
  </main>

  <footer class="mt-14 border-t border-black/[0.04] dark:border-white/[0.04] pt-4 text-center text-[11px] text-slate-500 flex flex-wrap justify-center gap-4">
    <span>Local-first PWA</span>
    <span>•</span>
    <span>Local IndexedDB</span>
    <span>•</span>
    <span>E2E WebRTC P2P Sync</span>
  </footer>
</div>

<Toaster />
