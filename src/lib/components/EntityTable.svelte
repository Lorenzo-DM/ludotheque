<script lang="ts">
  import type { EntityConfig, FieldDef } from "../entities";
  import { live, tabella, righeAttive, nuovoUid, nuovoTimestamp, eliminaSoft, ripristina, type RigaDb } from "../db";
  import { PIATTAFORME, STORE_SUGGERITI } from "../types";
  import { euro, dataIt, normalizza, oggiIso } from "../format";
  import { toast } from "../toast.svelte";
  import Icona from "./Icona.svelte";

  let { config }: { config: EntityConfig } = $props();

  // svelte-ignore state_referenced_locally
  const cfg = config;
  const tab = tabella(cfg.tabella);
  const idBase = `et-${cfg.tabella}`;

  const store = live(() => righeAttive(cfg.tabella));
  const caricato = $derived($store !== undefined);
  const righe = $derived($store ?? []);

  // Campi notevoli
  const campoPiattaforma = cfg.fields.find((f) => f.key === "piattaforma");
  const campoStore = cfg.fields.find((f) => f.key === "store");
  const campoPrezzo = cfg.fields.find((f) => f.type === "number");
  const campoData = cfg.fields.find((f) => f.type === "date");
  const campiBool = cfg.fields.filter((f) => f.type === "bool");
  const campiCercabili = cfg.fields.filter((f) => f.type !== "bool");

  // Layout desktop vs mobile
  const mq = matchMedia("(min-width: 768px)");
  let desktop = $state(mq.matches);
  $effect(() => {
    const f = (e: MediaQueryListEvent) => (desktop = e.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  });

  function formatta(f: FieldDef, v: unknown): string {
    if (f.type === "bool") return v ? "Sì" : "No";
    if (f.type === "number") return euro(v as number | null);
    if (f.type === "date") return dataIt(v as string | null);
    return (v as string) || "—";
  }

  // Piattaforme dinamiche
  const conteggioPiattaforme = $derived.by(() => {
    const m = new Map<string, number>();
    for (const r of righe) if (r.piattaforma) m.set(r.piattaforma, (m.get(r.piattaforma) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  });
  const opzioniPiattaforma = $derived([...new Set([...PIATTAFORME, ...conteggioPiattaforme.map(([p]) => p)])]);

  // Negozi/Store dinamici usati nel DB + suggeriti
  const opzioniStore = $derived.by(() => {
    const m = new Set<string>(STORE_SUGGERITI);
    for (const r of righe) if (r.store) m.add(r.store);
    return [...m];
  });

  // Filtri & ricerca
  let ricerca = $state("");
  let filtroPiattaforma = $state("");
  const filtroAttivo = $derived(ricerca.trim() !== "" || filtroPiattaforma !== "");

  // Ordinamento
  const sortKeyLS = `sort-${cfg.tabella}`;
  let sortKey: string | null = $state(localStorage.getItem(sortKeyLS) || null);
  let sortDir: 1 | -1 = $state(localStorage.getItem(sortKeyLS + "-dir") === "-1" ? -1 : 1);

  function impostaSort(key: string | null, dir: 1 | -1 = 1) {
    sortKey = key;
    sortDir = dir;
    if (key) {
      localStorage.setItem(sortKeyLS, key);
      localStorage.setItem(sortKeyLS + "-dir", String(dir));
    } else {
      localStorage.removeItem(sortKeyLS);
      localStorage.removeItem(sortKeyLS + "-dir");
    }
  }

  function toggleSort(f: FieldDef) {
    if (sortKey !== f.key) impostaSort(f.key, 1);
    else if (sortDir === 1) impostaSort(f.key, -1);
    else impostaSort(null);
  }

  const vuoto = (v: unknown) => v == null || v === "";

  const righeOrdinate = $derived(
    [...righe].sort((a, b) => {
      if (sortKey) {
        const va = a[sortKey];
        const vb = b[sortKey];
        if (vuoto(va) || vuoto(vb)) return vuoto(va) === vuoto(vb) ? 0 : vuoto(va) ? 1 : -1;
        const c =
          typeof va === "string" || typeof vb === "string"
            ? String(va).localeCompare(String(vb), "it", { numeric: true, sensitivity: "base" })
            : Number(va) - Number(vb);
        return c * sortDir;
      }
      return (a.ordine ?? a.id ?? 0) - (b.ordine ?? b.id ?? 0);
    })
  );

  const righeFiltrate = $derived.by(() => {
    const q = normalizza(ricerca.trim());
    return righeOrdinate.filter(
      (r) =>
        (!filtroPiattaforma || r.piattaforma === filtroPiattaforma) &&
        (!q || normalizza(campiCercabili.map((f) => formatta(f, r[f.key])).join(" ")).includes(q))
    );
  });

  const totaleFiltrato = $derived(
    campoPrezzo ? righeFiltrate.reduce((s, r) => s + (Number(r[campoPrezzo.key]) || 0), 0) : 0
  );

  const riordinabile = $derived(sortKey === null && !filtroAttivo);

  // Riordino Drag & Drop
  let dragId: number | null = $state(null);
  let sopraId: number | null = $state(null);

  async function salvaOrdine(ordinate: RigaDb[]) {
    const ora = nuovoTimestamp();
    const cambiate = ordinate.flatMap((r, i) => (r.id != null && r.ordine !== i ? [{ key: r.id, changes: { ordine: i, updatedAt: ora } }] : []));
    if (cambiate.length) await tab.bulkUpdate(cambiate);
  }

  function spostaDrag(fromId: number, toId: number) {
    if (fromId === toId) return;
    const arr = [...righeOrdinate];
    const from = arr.findIndex((r) => r.id === fromId);
    const to = arr.findIndex((r) => r.id === toId);
    if (from < 0 || to < 0) return;
    const [spostata] = arr.splice(from, 1);
    arr.splice(to, 0, spostata);
    salvaOrdine(arr);
  }

  function sposta(id: number | undefined, dir: -1 | 1) {
    const i = righeOrdinate.findIndex((r) => r.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= righeOrdinate.length) return;
    const arr = [...righeOrdinate];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    salvaOrdine(arr);
  }

  // Modale Form
  let dlg: HTMLDialogElement;
  let inEditId: number | null = $state(null);
  let form: Record<string, any> = $state({});

  function campoVuoto(f: FieldDef) {
    return f.type === "bool" ? false : f.type === "number" ? null : "";
  }

  function apriNuovo() {
    form = Object.fromEntries(cfg.fields.map((f) => [f.key, campoVuoto(f)]));
    if (filtroPiattaforma && campoPiattaforma) form.piattaforma = filtroPiattaforma;
    inEditId = null;
    dlg.showModal();
  }

  function apriEdit(r: RigaDb) {
    form = { ...r };
    inEditId = r.id ?? null;
    dlg.showModal();
  }

  async function salva(e: SubmitEvent) {
    e.preventDefault();
    const dati: RigaDb = { ...$state.snapshot(form), updatedAt: nuovoTimestamp() };
    for (const f of cfg.fields) {
      const v = dati[f.key];
      if (f.type === "number") dati[f.key] = v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v);
      else if (f.type === "date") dati[f.key] = v || null;
      else if (f.type === "text" || f.type === "select") dati[f.key] = String(v ?? "").trim();
    }
    if (!dati.nome) return;
    if (inEditId != null) {
      await tab.update(inEditId, dati);
      toast(`"${dati.nome}" aggiornato`, { tipo: "ok" });
    } else {
      const maxOrdine = righe.reduce((m, r) => Math.max(m, (r.ordine ?? 0) + 1), 0);
      await tab.add({ ...dati, uid: nuovoUid(), ordine: maxOrdine, eliminato: false });
      toast(`"${dati.nome}" aggiunto`, { tipo: "ok" });
    }
    dlg.close();
  }

  async function elimina(r: RigaDb) {
    if (r.id == null) return;
    const id = r.id;
    await eliminaSoft(cfg.tabella, id);
    if (inEditId === id) dlg.close();
    toast(`"${r.nome}" eliminato`, { azione: { label: "Annulla", fn: () => ripristina(cfg.tabella, id) } });
  }

  async function toggleBool(r: RigaDb, key: string) {
    if (r.id != null) await tab.update(r.id, { [key]: !r[key], updatedAt: nuovoTimestamp() });
  }

  async function segnaPreso(r: RigaDb) {
    if (r.id == null) return;
    const giochi = tabella("giochi");
    const esistenti = await righeAttive("giochi");
    const ordine = esistenti.reduce((m, g) => Math.max(m, (g.ordine ?? 0) + 1), 0);
    const idGioco = await giochi.add({
      uid: nuovoUid(),
      ordine,
      nome: r.nome,
      piattaforma: r.piattaforma || "Altro",
      store: r.store || "",
      sigillato: false,
      completo: false,
      steelbook: false,
      regalo: false,
      pagato: null,
      acquistatoIl: oggiIso(),
      note: r.note ?? "",
      eliminato: false,
      updatedAt: nuovoTimestamp()
    });
    const idDesiderio = r.id;
    await eliminaSoft("wishlist", idDesiderio);
    toast(`"${r.nome}" aggiunto a Giochi`, {
      tipo: "ok",
      azione: {
        label: "Annulla",
        fn: async () => {
          await eliminaSoft("giochi", idGioco);
          await ripristina("wishlist", idDesiderio);
        }
      }
    });
  }

  const opzioniSort = $derived([
    { v: "", label: "Ordine manuale" },
    ...cfg.fields.filter((f) => f.type !== "bool").flatMap((f) => [
      { v: `${f.key}:1`, label: `${f.label} (Crescente)` },
      { v: `${f.key}:-1`, label: `${f.label} (Decrescente)` }
    ])
  ]);
  const valoreSort = $derived(sortKey ? `${sortKey}:${sortDir}` : "");
  function cambiaSortMobile(v: string) {
    if (!v) return impostaSort(null);
    const [k, d] = v.split(":");
    impostaSort(k, d === "-1" ? -1 : 1);
  }
</script>

<!-- Barra strumenti e filtri -->
<div class="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
  <div class="flex items-center gap-2">
    <h2 class="text-sm font-semibold tracking-tight uppercase text-slate-800 dark:text-slate-300">
      {cfg.titolo}
    </h2>
    <span class="rounded-full bg-black/[0.05] dark:bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-400">
      {filtroAttivo ? `${righeFiltrate.length} / ${righe.length}` : righe.length}
    </span>
  </div>

  <button type="button" onclick={apriNuovo} class="btn btn-primario">
    <Icona nome="aggiungi" class="size-3.5" />
    <span>Nuovo</span>
  </button>
</div>

<!-- Filtri & Ricerca compatti -->
<div class="mb-4 flex flex-wrap items-center gap-2">
  <div class="relative grow sm:max-w-xs">
    <Icona nome="cerca" class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    <input
      type="search"
      placeholder="Cerca nella lista..."
      bind:value={ricerca}
      class="campo w-full pl-8"
    />
  </div>

  {#if campoPiattaforma && conteggioPiattaforme.length > 1}
    <div class="relative">
      <select bind:value={filtroPiattaforma} class="campo appearance-none pr-7">
        <option value="">Tutte le piattaforme</option>
        {#each conteggioPiattaforme as [p, n] (p)}
          <option value={p}>{p} ({n})</option>
        {/each}
      </select>
      <Icona nome="filtro" class="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    </div>
  {/if}

  {#if !desktop}
    <div class="relative grow sm:grow-0">
      <select value={valoreSort} onchange={(e) => cambiaSortMobile(e.currentTarget.value)} class="campo w-full appearance-none pr-7">
        {#each opzioniSort as o (o.v)}
          <option value={o.v}>{o.label}</option>
        {/each}
      </select>
      <Icona nome="su" class="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    </div>
  {/if}
</div>

{#if !caricato}
  <div class="card py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
    <Icona nome="punto" class="size-3.5 animate-spin text-indigo-400" />
    <span>Caricamento elementi...</span>
  </div>
{:else if righe.length === 0}
  <div class="card py-12 text-center text-xs text-slate-400">
    <p class="font-medium text-slate-700 dark:text-slate-300">Nessun elemento in {cfg.titolo}</p>
    <p class="mt-1 text-slate-500">Aggiungi un elemento oppure importa il tuo archivio da Backup.</p>
  </div>
{:else if righeFiltrate.length === 0}
  <div class="card py-8 text-center text-xs text-slate-400">
    <span>Nessun risultato per i filtri selezionati.</span>
    <button type="button" class="ml-2 font-medium text-indigo-600 dark:text-indigo-400 hover:underline" onclick={() => { ricerca = ""; filtroPiattaforma = ""; }}>
      Azzera filtri
    </button>
  </div>
{:else if desktop}
  <!-- Vista Tabella Desktop -->
  <div class="overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/[0.07] glass-panel">
    <table class="w-full text-left text-xs">
      <thead class="border-b border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        <tr>
          <th class="w-7 px-2 py-2 text-center"></th>
          {#each cfg.fields as f (f.key)}
            <th class="px-2.5 py-2 whitespace-nowrap {f.type === 'bool' ? 'text-center' : ''}">
              <button
                type="button"
                onclick={() => toggleSort(f)}
                class="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition {sortKey === f.key ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}"
              >
                <span>{f.label}</span>
                {#if sortKey === f.key}
                  <Icona nome={sortDir === 1 ? "su" : "giu"} class="size-3 text-indigo-600 dark:text-indigo-400" />
                {/if}
              </button>
            </th>
          {/each}
          <th class="w-16 px-2 py-2 text-right"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
        {#each righeFiltrate as r (r.id)}
          <tr
            class="group transition-colors duration-100 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] {dragId === r.id ? 'opacity-30' : ''} {sopraId === r.id && dragId != null && dragId !== r.id ? 'bg-indigo-500/10' : ''}"
            draggable={riordinabile}
            ondragstart={(e) => { dragId = r.id ?? null; e.dataTransfer?.setData("text/plain", String(r.id)); }}
            ondragover={(e) => { if (dragId != null) { e.preventDefault(); sopraId = r.id ?? null; } }}
            ondragleave={() => { if (sopraId === r.id) sopraId = null; }}
            ondrop={(e) => {
              e.preventDefault();
              if (dragId != null && sopraId != null) spostaDrag(dragId, sopraId);
              dragId = null; sopraId = null;
            }}
            ondragend={() => { dragId = null; sopraId = null; }}
          >
            <!-- Handle Drag -->
            <td class="px-1.5 py-1.5 text-center text-slate-400 dark:text-slate-600">
              {#if riordinabile}
                <span class="inline-grid size-5 place-items-center cursor-grab text-slate-400 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-300" title="Trascina">
                  <Icona nome="trascina" class="size-3.5" />
                </span>
              {/if}
            </td>

            {#each cfg.fields as f (f.key)}
              {#if f.type === "bool"}
                <td class="px-2 py-1.5 text-center">
                  <button
                    type="button"
                    onclick={() => toggleBool(r, f.key)}
                    aria-pressed={!!r[f.key]}
                    class="inline-grid size-5 place-items-center rounded transition {r[f.key] ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' : 'text-slate-400 dark:text-slate-600 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-slate-700 dark:hover:text-slate-400'}"
                  >
                    {#if r[f.key]}
                      <Icona nome="preso" class="size-3 stroke-[2.5]" />
                    {:else}
                      <span class="text-[10px]">•</span>
                    {/if}
                  </button>
                </td>
              {:else if f.key === "nome"}
                <td class="px-2.5 py-1.5 font-medium text-slate-900 dark:text-slate-100">
                  <button type="button" class="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition" onclick={() => apriEdit(r)}>
                    {r.nome}
                  </button>
                </td>
              {:else if f.key === "piattaforma"}
                <td class="px-2.5 py-1.5 whitespace-nowrap">
                  {#if r.piattaforma}
                    <span class="badge badge-piattaforma">{r.piattaforma}</span>
                  {:else}
                    <span class="text-slate-400 dark:text-slate-600">—</span>
                  {/if}
                </td>
              {:else if f.key === "store"}
                <td class="px-2.5 py-1.5 whitespace-nowrap">
                  {#if r.store}
                    <span class="badge badge-neutro">{r.store}</span>
                  {:else}
                    <span class="text-slate-400 dark:text-slate-600">—</span>
                  {/if}
                </td>
              {:else}
                <td class="px-2.5 py-1.5 {f.type === 'number' ? 'text-right tabular-nums font-mono text-slate-700 dark:text-slate-300' : ''} {f.lungo ? 'max-w-56 truncate text-slate-500 dark:text-slate-400' : 'whitespace-nowrap text-slate-700 dark:text-slate-300'} {vuoto(r[f.key]) ? 'text-slate-400 dark:text-slate-600' : ''}" title={f.lungo ? r[f.key] : undefined}>
                  {formatta(f, r[f.key])}
                </td>
              {/if}
            {/each}

            <!-- Azioni Riga -->
            <td class="px-2 py-1.5 text-right whitespace-nowrap">
              <div class="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition">
                {#if cfg.tabella === "wishlist"}
                  <button type="button" onclick={() => segnaPreso(r)} class="btn-icona hover:text-emerald-500" title="Segna come acquistato">
                    <Icona nome="preso" class="size-3.5" />
                  </button>
                {/if}
                <button type="button" onclick={() => apriEdit(r)} class="btn-icona hover:text-indigo-500" title="Modifica">
                  <Icona nome="modifica" class="size-3.5" />
                </button>
                <button type="button" onclick={() => elimina(r)} class="btn-icona hover:text-rose-500" title="Elimina">
                  <Icona nome="elimina" class="size-3.5" />
                </button>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
      {#if campoPrezzo}
        <tfoot class="border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.01] dark:bg-white/[0.01] text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <tr>
            <td></td>
            <td class="px-2.5 py-2" colspan={cfg.fields.indexOf(campoPrezzo)}>Totale spesa ({righeFiltrate.length})</td>
            <td class="px-2.5 py-2 text-right font-mono font-semibold text-slate-900 dark:text-slate-200 tabular-nums">{euro(totaleFiltrato)}</td>
            <td colspan={cfg.fields.length - cfg.fields.indexOf(campoPrezzo)}></td>
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
{:else}
  <!-- Vista Mobile Ottimizzata -->
  <ul class="space-y-1.5">
    {#each righeFiltrate as r, i (r.id)}
      <li class="card flex items-center gap-2 p-2.5">
        {#if riordinabile}
          <div class="flex flex-col">
            <button type="button" class="btn-icona size-6 disabled:opacity-20" disabled={i === 0} onclick={() => sposta(r.id, -1)}>
              <Icona nome="su" class="size-3" />
            </button>
            <button type="button" class="btn-icona size-6 disabled:opacity-20" disabled={i === righeFiltrate.length - 1} onclick={() => sposta(r.id, 1)}>
              <Icona nome="giu" class="size-3" />
            </button>
          </div>
        {/if}

        <button type="button" class="min-w-0 grow text-left" onclick={() => apriEdit(r)}>
          <div class="flex items-baseline justify-between gap-2">
            <span class="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{r.nome}</span>
            {#if campoPrezzo && r[campoPrezzo.key] != null}
              <span class="shrink-0 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">{euro(r[campoPrezzo.key])}</span>
            {/if}
          </div>

          <div class="mt-1 flex flex-wrap items-center gap-1.5">
            {#if r.piattaforma}
              <span class="badge badge-piattaforma">{r.piattaforma}</span>
            {/if}
            {#if r.store}
              <span class="badge badge-neutro">{r.store}</span>
            {/if}
            {#each campiBool as f (f.key)}
              {#if r[f.key]}
                <span class="badge badge-attivo">{f.label}</span>
              {/if}
            {/each}
            {#if campoData && r[campoData.key]}
              <span class="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{dataIt(r[campoData.key])}</span>
            {/if}
          </div>

          {#if r.note}
            <p class="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{r.note}</p>
          {/if}
        </button>

        <div class="flex items-center gap-0.5 shrink-0">
          {#if cfg.tabella === "wishlist"}
            <button type="button" onclick={() => segnaPreso(r)} class="btn-icona hover:text-emerald-500" title="Sposta in Giochi">
              <Icona nome="preso" class="size-3.5" />
            </button>
          {/if}
          <button type="button" onclick={() => elimina(r)} class="btn-icona hover:text-rose-500" title="Elimina">
            <Icona nome="elimina" class="size-3.5" />
          </button>
        </div>
      </li>
    {/each}
  </ul>

  {#if campoPrezzo}
    <div class="mt-3 flex justify-between items-center px-2 text-xs text-slate-500 dark:text-slate-400">
      <span>Totale ({righeFiltrate.length} elementi)</span>
      <span class="font-mono font-semibold text-slate-900 dark:text-slate-200 tabular-nums">{euro(totaleFiltrato)}</span>
    </div>
  {/if}
{/if}

<!-- Dialog Modale Glassmorphic -->
<dialog bind:this={dlg} aria-labelledby="{idBase}-titolo" class="dialogo">
  <form onsubmit={salva} class="p-4 sm:p-5">
    <div class="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3 mb-4">
      <h3 id="{idBase}-titolo" class="text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white">
        {inEditId != null ? `Modifica ${cfg.singolare}` : `Nuovo ${cfg.singolare}`}
      </h3>
      <button type="button" class="btn-icona" aria-label="Chiudi" onclick={() => dlg.close()}>
        <Icona nome="chiudi" class="size-4" />
      </button>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      {#each cfg.fields.filter((f) => f.type !== "bool") as f (f.key)}
        <label class="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 {f.key === 'nome' || f.lungo ? 'sm:col-span-2' : ''}">
          <span>{f.label}</span>
          {#if f.key === "nome"}
            <!-- svelte-ignore a11y_autofocus -->
            <input type="text" bind:value={form[f.key]} required autofocus autocomplete="off" class="campo" />
          {:else if f.key === "store"}
            <input type="text" list="{idBase}-stores" bind:value={form[f.key]} autocomplete="off" placeholder="es. Amazon, Vinted, Subito..." class="campo" />
          {:else if f.type === "select"}
            <input type="text" list="{idBase}-piattaforme" bind:value={form[f.key]} autocomplete="off" placeholder="Seleziona o digita..." class="campo" />
          {:else if f.type === "number"}
            <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={form[f.key]} class="campo" />
          {:else if f.type === "date"}
            <input type="date" bind:value={form[f.key]} class="campo" />
          {:else if f.lungo}
            <textarea bind:value={form[f.key]} rows="2" class="campo resize-y"></textarea>
          {:else}
            <input type="text" bind:value={form[f.key]} autocomplete="off" class="campo" />
          {/if}
        </label>
      {/each}

      {#if campiBool.length}
        <div class="sm:col-span-2 pt-1">
          <span class="block mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">Opzioni</span>
          <div class="flex flex-wrap gap-2">
            {#each campiBool as f (f.key)}
              <label class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition border {form[f.key] ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-300' : 'bg-black/[0.02] dark:bg-white/[0.03] border-black/[0.06] dark:border-white/[0.06] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-300'}">
                <input type="checkbox" bind:checked={form[f.key]} class="size-3.5 accent-indigo-500 rounded" />
                <span>{f.label}</span>
              </label>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <div class="flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-4 mt-5">
      {#if inEditId != null}
        <button type="button" class="btn btn-pericolo" onclick={() => { const r = righe.find((x) => x.id === inEditId); if (r) elimina(r); }}>
          <Icona nome="elimina" class="size-3.5" />
          <span>Elimina</span>
        </button>
      {:else}
        <div></div>
      {/if}
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-secondario" onclick={() => dlg.close()}>Annulla</button>
        <button type="submit" class="btn btn-primario">Salva</button>
      </div>
    </div>
  </form>

  <datalist id="{idBase}-piattaforme">
    {#each opzioniPiattaforma as p (p)}<option value={p}></option>{/each}
  </datalist>

  <datalist id="{idBase}-stores">
    {#each opzioniStore as s (s)}<option value={s}></option>{/each}
  </datalist>
</dialog>
