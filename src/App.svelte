<script lang="ts">
  import { onMount } from "svelte";
  import EntityTable from "./lib/components/EntityTable.svelte";
  import Backup from "./lib/components/Backup.svelte";
  import SyncPanel from "./lib/components/SyncPanel.svelte";
  import Toaster from "./lib/components/Toaster.svelte";
  import Icona, { type NomeIcona } from "./lib/components/Icona.svelte";
  import { GIOCHI_CFG, COLLECTOR_CFG, CONSOLE_CFG, WISHLIST_CFG } from "./lib/entities";
  import { statoSync, avviaSyncSalvata } from "./lib/sync.svelte";
  import { backupScaduto } from "./lib/backup-info.svelte";
  import { temaAttuale, alternaTema, inizializzaTema } from "./lib/theme.svelte";
  import { db, live } from "./lib/db";

  const tabs: { id: "giochi" | "collector" | "console" | "wishlist" | "stats" | "sync" | "backup"; label: string; icona: NomeIcona }[] = [
    { id: "giochi", label: "Giochi", icona: "giochi" },
    { id: "collector", label: "Collector", icona: "collector" },
    { id: "console", label: "Console", icona: "console" },
    { id: "wishlist", label: "Wishlist", icona: "wishlist" },
    { id: "stats", label: "Statistiche", icona: "stats" },
    { id: "sync", label: "Sync", icona: "sync" },
    { id: "backup", label: "Backup", icona: "backup" }
  ];
  type Tab = (typeof tabs)[number]["id"];

  const daHash = (): Tab => {
    const h = location.hash.slice(1);
    return tabs.some((t) => t.id === h) ? (h as Tab) : "giochi";
  };
  let tab: Tab = $state(daHash());

  $effect(() => {
    const t = tabs.find((x) => x.id === tab);
    document.title = `${t?.label} — Collezione`;
  });

  const conteggi = live(async () => ({
    giochi: await db.giochi.filter((g) => !g.eliminato).count(),
    collector: await db.collector.filter((c) => !c.eliminato).count(),
    console: await db.console.filter((c) => !c.eliminato).count(),
    wishlist: await db.wishlist.filter((w) => !w.eliminato).count()
  }));

  const haDati = $derived(($conteggi?.giochi ?? 0) + ($conteggi?.collector ?? 0) + ($conteggi?.console ?? 0) > 0);
  let promemoriaChiuso = $state(sessionStorage.getItem("promemoria-backup") === "1");
  const mostraPromemoria = $derived(haDati && backupScaduto() && !promemoriaChiuso && tab !== "backup");

  onMount(() => {
    inizializzaTema();
    const aggiorna = () => (tab = daHash());
    addEventListener("hashchange", aggiorna);
    avviaSyncSalvata();
    return () => removeEventListener("hashchange", aggiorna);
  });
</script>

<div class="mx-auto min-h-dvh max-w-6xl px-3 sm:px-6 pt-3 sm:pt-5 pb-20">
  <!-- Top Bar con Glassmorphism -->
  <header class="mb-4 flex items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.06] pb-3.5">
    <div class="flex items-center gap-2.5">
      <div class="grid size-8 place-items-center rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-500 dark:text-indigo-400 shadow-sm shadow-indigo-500/10">
        <Icona nome="giochi" class="size-4" />
      </div>
      <div>
        <h1 class="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <span>Collezione</span>
          <span class="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">Library</span>
        </h1>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <!-- Toggle Tema Chiaro / Scuro -->
      <button
        type="button"
        onclick={alternaTema}
        class="btn-icona"
        title="Cambia tema ({temaAttuale.effettivo === 'dark' ? 'passa a tema chiaro' : 'passa a tema scuro'})"
        aria-label="Cambia tema"
      >
        <Icona nome={temaAttuale.effettivo === "dark" ? "sole" : "luna"} class="size-4 text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition" />
      </button>

      <!-- Indicatore Sync -->
      <a
        href="#sync"
        class="group flex items-center gap-2 rounded-full px-2.5 py-1 text-xs transition glass-panel-subtle hover:border-black/20 dark:hover:border-white/20"
        title="Stato sincronizzazione P2P"
      >
        <span class="relative flex size-2">
          {#if statoSync.attivo && statoSync.connessi > 0}
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60"></span>
            <span class="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
          {:else if statoSync.attivo}
            <span class="relative inline-flex size-2 rounded-full bg-amber-400 animate-pulse"></span>
          {:else}
            <span class="relative inline-flex size-2 rounded-full bg-slate-400 dark:bg-slate-500"></span>
          {/if}
        </span>
        <span class="text-[11px] font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white">
          {#if !statoSync.attivo}
            Locale
          {:else if statoSync.connessi === 0}
            In attesa
          {:else}
            {statoSync.connessi} {statoSync.connessi === 1 ? 'peer' : 'peers'}
          {/if}
        </span>
      </a>
    </div>
  </header>

  <!-- Sticky Navigation Bar Glassmorphic -->
  <nav class="sticky top-2 z-30 mb-5 rounded-xl p-1 glass-panel" aria-label="Sezioni dell'applicazione">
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
            <Icona nome={t.icona} class="size-3.5 {tab === t.id ? 'text-white' : 'text-slate-400'}" />
            <span>{t.label}</span>
            {#if $conteggi && t.id in $conteggi}
              <span class="ml-0.5 rounded px-1 py-0.2 text-[10px] tabular-nums font-semibold
                {tab === t.id ? 'bg-indigo-700/80 text-white' : 'bg-black/[0.05] dark:bg-white/[0.06] text-slate-600 dark:text-slate-400'}">
                {$conteggi[t.id as keyof typeof $conteggi]}
              </span>
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <!-- Promemoria Backup -->
  {#if mostraPromemoria}
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 glass-panel border-amber-500/20 bg-amber-500/[0.05] text-xs text-amber-800 dark:text-amber-200">
      <div class="flex items-center gap-2.5">
        <Icona nome="avviso" class="size-4 shrink-0 text-amber-500 dark:text-amber-400" />
        <span>Nessun backup recente. Ricordati di esportare una copia locale dei tuoi dati.</span>
      </div>
      <div class="flex items-center gap-2 ml-auto">
        <a href="#backup" class="font-semibold text-amber-700 dark:text-amber-300 underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-100">Esporta</a>
        <button type="button" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-2" onclick={() => { promemoriaChiuso = true; sessionStorage.setItem("promemoria-backup", "1"); }}>
          <Icona nome="chiudi" class="size-3.5" />
        </button>
      </div>
    </div>
  {/if}

  <main>
    {#if tab === "giochi"}<EntityTable config={GIOCHI_CFG} />
    {:else if tab === "collector"}<EntityTable config={COLLECTOR_CFG} />
    {:else if tab === "console"}<EntityTable config={CONSOLE_CFG} />
    {:else if tab === "wishlist"}<EntityTable config={WISHLIST_CFG} />
    {:else if tab === "stats"}
      {#await import("./lib/components/Stats.svelte")}
        <div class="card py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <Icona nome="punto" class="size-4 animate-spin text-indigo-400" />
          <span>Caricamento statistiche...</span>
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
    <span>IndexedDB locale</span>
    <span>•</span>
    <span>Sync P2P E2E WebRTC</span>
  </footer>
</div>

<Toaster />
