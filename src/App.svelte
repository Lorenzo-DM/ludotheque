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
  import { currentLocale, toggleLocale, initLocale, t, type TranslationKey } from "./lib/i18n.svelte";
  import { db, live } from "./lib/db";

  const tabs: { id: "games" | "collectors" | "consoles" | "wishlist" | "stats" | "sync" | "backup"; labelKey: TranslationKey; icon: IconName }[] = [
    { id: "games", labelKey: "nav.games", icon: "games" },
    { id: "collectors", labelKey: "nav.collectors", icon: "collectors" },
    { id: "consoles", labelKey: "nav.consoles", icon: "consoles" },
    { id: "wishlist", labelKey: "nav.wishlist", icon: "wishlist" },
    { id: "stats", labelKey: "nav.stats", icon: "stats" },
    { id: "sync", labelKey: "nav.sync", icon: "sync" },
    { id: "backup", labelKey: "nav.backup", icon: "backup" }
  ];
  type Tab = (typeof tabs)[number]["id"];

  const fromHash = (): Tab => {
    const h = location.hash.slice(1);
    return tabs.some((item) => item.id === h) ? (h as Tab) : "games";
  };
  let tab: Tab = $state(fromHash());

  $effect(() => {
    const current = tabs.find((x) => x.id === tab);
    document.title = `${current ? t(current.labelKey) : ""} — Ludotheque`;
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
    initLocale();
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
          <span class="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">{t("app.badge")}</span>
        </h1>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <!-- Language Switcher (IT / EN) -->
      <button
        type="button"
        onclick={toggleLocale}
        class="btn-icon px-2 w-auto text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-300 hover:text-indigo-500 dark:hover:text-indigo-400"
        title={t("header.switchLang")}
        aria-label={t("header.switchLang")}
      >
        {currentLocale.value.toUpperCase()}
      </button>

      <!-- Light / Dark Theme Toggle -->
      <button
        type="button"
        onclick={toggleTheme}
        class="btn-icon"
        title={t("header.switchTheme", { mode: currentTheme.effective === "dark" ? t("header.switchToLight") : t("header.switchToDark") })}
        aria-label={t("header.switchThemeAria")}
      >
        <Icon name={currentTheme.effective === "dark" ? "sun" : "moon"} class="size-4 text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition" />
      </button>

      <!-- Sync Indicator -->
      <a
        href="#sync"
        class="group flex items-center gap-2 rounded-full px-2.5 py-1 text-xs transition glass-panel-subtle hover:border-black/20 dark:hover:border-white/20"
        title={t("header.syncStatusTitle")}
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
            {t("header.syncLocal")}
          {:else if syncState.peers === 0}
            {t("header.syncWaiting")}
          {:else}
            {syncState.peers === 1 ? t("header.syncPeer", { count: syncState.peers }) : t("header.syncPeers", { count: syncState.peers })}
          {/if}
        </span>
      </a>
    </div>
  </header>

  <!-- Sticky Glassmorphic Navigation Bar -->
  <nav class="sticky top-2 z-30 mb-5 rounded-xl p-1 glass-panel" aria-label={t("nav.aria")}>
    <ul class="flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {#each tabs as item (item.id)}
        <li>
          <a
            href="#{item.id}"
            aria-current={tab === item.id ? "page" : undefined}
            class="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150
              {tab === item.id
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'}"
          >
            <Icon name={item.icon} class="size-3.5 {tab === item.id ? 'text-white' : 'text-slate-400'}" />
            <span>{t(item.labelKey)}</span>
            {#if $counts && item.id in $counts}
              <span class="ml-0.5 rounded px-1 py-0.2 text-[10px] tabular-nums font-semibold
                {tab === item.id ? 'bg-indigo-700/80 text-white' : 'bg-black/[0.05] dark:bg-white/[0.06] text-slate-600 dark:text-slate-400'}">
                {$counts[item.id as keyof typeof $counts]}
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
        <span>{t("reminder.text")}</span>
      </div>
      <div class="flex items-center gap-2 ml-auto">
        <a href="#backup" class="font-semibold text-amber-700 dark:text-amber-300 underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-100">{t("reminder.export")}</a>
        <button type="button" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-2" aria-label={t("reminder.dismiss")} onclick={() => { reminderDismissed = true; sessionStorage.setItem("backup-reminder", "1"); }}>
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
          <span>{t("stats.loading")}</span>
        </div>
      {:then m}
        <m.default />
      {/await}
    {:else if tab === "sync"}<SyncPanel />
    {:else if tab === "backup"}<Backup />
    {/if}
  </main>

  <footer class="mt-14 border-t border-black/[0.04] dark:border-white/[0.04] pt-4 text-center text-[11px] text-slate-500 flex flex-wrap justify-center gap-4">
    <span>{t("footer.pwa")}</span>
    <span>•</span>
    <span>{t("footer.db")}</span>
    <span>•</span>
    <span>{t("footer.sync")}</span>
  </footer>
</div>

<Toaster />
