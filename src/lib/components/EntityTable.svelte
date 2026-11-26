<script lang="ts">
  import type { EntityConfig, FieldDef } from "../entities";
  import { live, getTable, activeRows, newUid, nowTimestamp, softDelete, restoreRow, type DbRow } from "../db";
  import { PLATFORMS, SUGGESTED_STORES } from "../types";
  import { formatCurrency, formatDate, normalizeText, todayIso } from "../format";
  import { currentLocale, t } from "../i18n.svelte";
  import { toast } from "../toast.svelte";
  import Icon from "./Icon.svelte";

  let { config }: { config: EntityConfig } = $props();

  // svelte-ignore state_referenced_locally
  const cfg = config;
  const tab = getTable(cfg.table);
  const idBase = `et-${cfg.table}`;

  const store = live(() => activeRows(cfg.table));
  const loaded = $derived($store !== undefined);
  const rows = $derived($store ?? []);

  // Key fields
  const platformField = cfg.fields.find((f) => f.key === "platform");
  const priceField = cfg.fields.find((f) => f.type === "number");
  const dateField = cfg.fields.find((f) => f.type === "date");
  const boolFields = cfg.fields.filter((f) => f.type === "bool");
  const searchableFields = cfg.fields.filter((f) => f.type !== "bool");

  // Desktop vs mobile layout
  const mq = matchMedia("(min-width: 768px)");
  let desktop = $state(mq.matches);
  $effect(() => {
    const f = (e: MediaQueryListEvent) => (desktop = e.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  });

  function formatValue(f: FieldDef, v: unknown): string {
    if (f.type === "bool") return v ? t("common.yes") : t("common.no");
    if (f.type === "number") return formatCurrency(v as number | null);
    if (f.type === "date") return formatDate(v as string | null);
    return (v as string) || "—";
  }

  // Dynamic platforms
  const platformCounts = $derived.by(() => {
    const m = new Map<string, number>();
    for (const r of rows) if (r.platform) m.set(r.platform, (m.get(r.platform) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  });
  const platformOptions = $derived([...new Set([...PLATFORMS, ...platformCounts.map(([p]) => p)])]);

  // Dynamic stores used in DB + suggested defaults
  const storeOptions = $derived.by(() => {
    const m = new Set<string>(SUGGESTED_STORES);
    for (const r of rows) if (r.store) m.add(r.store);
    return [...m];
  });

  // Filters & search
  let search = $state("");
  let platformFilter = $state("");
  const filterActive = $derived(search.trim() !== "" || platformFilter !== "");

  // Sorting
  const sortKeyLS = `sort-${cfg.table}`;
  let sortKey: string | null = $state(localStorage.getItem(sortKeyLS) || null);
  let sortDir: 1 | -1 = $state(localStorage.getItem(sortKeyLS + "-dir") === "-1" ? -1 : 1);

  function setSort(key: string | null, dir: 1 | -1 = 1) {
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
    if (sortKey !== f.key) setSort(f.key, 1);
    else if (sortDir === 1) setSort(f.key, -1);
    else setSort(null);
  }

  const isEmpty = (v: unknown) => v == null || v === "";

  const sortedRows = $derived(
    [...rows].sort((a, b) => {
      if (sortKey) {
        const va = a[sortKey];
        const vb = b[sortKey];
        if (isEmpty(va) || isEmpty(vb)) return isEmpty(va) === isEmpty(vb) ? 0 : isEmpty(va) ? 1 : -1;
        const c =
          typeof va === "string" || typeof vb === "string"
            ? String(va).localeCompare(String(vb), currentLocale.value, { numeric: true, sensitivity: "base" })
            : Number(va) - Number(vb);
        return c * sortDir;
      }
      return (a.order ?? a.id ?? 0) - (b.order ?? b.id ?? 0);
    })
  );

  const filteredRows = $derived.by(() => {
    const q = normalizeText(search.trim());
    return sortedRows.filter(
      (r) =>
        (!platformFilter || r.platform === platformFilter) &&
        (!q || normalizeText(searchableFields.map((f) => formatValue(f, r[f.key])).join(" ")).includes(q))
    );
  });

  const filteredTotal = $derived(
    priceField ? filteredRows.reduce((s, r) => s + (Number(r[priceField.key]) || 0), 0) : 0
  );

  const reorderable = $derived(sortKey === null && !filterActive);

  // Drag & Drop reordering
  let dragId: number | null = $state(null);
  let overId: number | null = $state(null);

  async function saveOrder(ordered: DbRow[]) {
    const now = nowTimestamp();
    const changed = ordered.flatMap((r, i) => (r.id != null && r.order !== i ? [{ key: r.id, changes: { order: i, updatedAt: now } }] : []));
    if (changed.length) await tab.bulkUpdate(changed);
  }

  function moveDrag(fromId: number, toId: number) {
    if (fromId === toId) return;
    const arr = [...sortedRows];
    const from = arr.findIndex((r) => r.id === fromId);
    const to = arr.findIndex((r) => r.id === toId);
    if (from < 0 || to < 0) return;
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    saveOrder(arr);
  }

  function moveRow(id: number | undefined, dir: -1 | 1) {
    const i = sortedRows.findIndex((r) => r.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sortedRows.length) return;
    const arr = [...sortedRows];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    saveOrder(arr);
  }

  // Modal Form
  let dlg: HTMLDialogElement;
  let editingId: number | null = $state(null);
  let form: Record<string, any> = $state({});

  function emptyValue(f: FieldDef) {
    return f.type === "bool" ? false : f.type === "number" ? null : "";
  }

  function openNew() {
    form = Object.fromEntries(cfg.fields.map((f) => [f.key, emptyValue(f)]));
    if (platformFilter && platformField) form.platform = platformFilter;
    editingId = null;
    dlg.showModal();
  }

  function openEdit(r: DbRow) {
    form = { ...r };
    editingId = r.id ?? null;
    dlg.showModal();
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const data: DbRow = { ...$state.snapshot(form), updatedAt: nowTimestamp() };
    for (const f of cfg.fields) {
      const v = data[f.key];
      if (f.type === "number") data[f.key] = v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v);
      else if (f.type === "date") data[f.key] = v || null;
      else if (f.type === "text" || f.type === "select") data[f.key] = String(v ?? "").trim();
    }
    if (!data.name) return;
    if (editingId != null) {
      await tab.update(editingId, data);
      toast(t("toast.updated", { name: data.name }), { type: "ok" });
    } else {
      const maxOrder = rows.reduce((m, r) => Math.max(m, (r.order ?? 0) + 1), 0);
      await tab.add({ ...data, uid: newUid(), order: maxOrder, deleted: false });
      toast(t("toast.added", { name: data.name }), { type: "ok" });
    }
    dlg.close();
  }

  async function remove(r: DbRow) {
    if (r.id == null) return;
    const id = r.id;
    await softDelete(cfg.table, id);
    if (editingId === id) dlg.close();
    toast(t("toast.deleted", { name: r.name }), { action: { label: t("common.undo"), fn: () => restoreRow(cfg.table, id) } });
  }

  async function toggleBool(r: DbRow, key: string) {
    if (r.id != null) await tab.update(r.id, { [key]: !r[key], updatedAt: nowTimestamp() });
  }

  async function markPurchased(r: DbRow) {
    if (r.id == null) return;
    const games = getTable("games");
    const existing = await activeRows("games");
    const order = existing.reduce((m, g) => Math.max(m, (g.order ?? 0) + 1), 0);
    const gameId = await games.add({
      uid: newUid(),
      order,
      name: r.name,
      platform: r.platform || "Other",
      store: r.store || "",
      sealed: false,
      complete: false,
      steelbook: false,
      gift: false,
      paid: null,
      purchasedAt: todayIso(),
      notes: r.notes ?? "",
      deleted: false,
      updatedAt: nowTimestamp()
    });
    const wishlistId = r.id;
    await softDelete("wishlist", wishlistId);
    toast(t("toast.movedToGames", { name: r.name }), {
      type: "ok",
      action: {
        label: t("common.undo"),
        fn: async () => {
          await softDelete("games", gameId);
          await restoreRow("wishlist", wishlistId);
        }
      }
    });
  }

  const sortOptions = $derived([
    { v: "", label: t("table.manualOrder") },
    ...cfg.fields.filter((f) => f.type !== "bool").flatMap((f) => [
      { v: `${f.key}:1`, label: t("table.sortAsc", { label: t(f.labelKey) }) },
      { v: `${f.key}:-1`, label: t("table.sortDesc", { label: t(f.labelKey) }) }
    ])
  ]);
  const sortValue = $derived(sortKey ? `${sortKey}:${sortDir}` : "");
  function handleMobileSort(v: string) {
    if (!v) return setSort(null);
    const [k, d] = v.split(":");
    setSort(k, d === "-1" ? -1 : 1);
  }
</script>

<!-- Toolbar -->
<div class="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
  <div class="flex items-center gap-2">
    <h2 class="text-sm font-semibold tracking-tight uppercase text-slate-800 dark:text-slate-300">
      {t(cfg.titleKey)}
    </h2>
    <span class="rounded-full bg-black/[0.05] dark:bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-400">
      {filterActive ? `${filteredRows.length} / ${rows.length}` : rows.length}
    </span>
  </div>

  <button type="button" onclick={openNew} class="btn btn-primary">
    <Icon name="add" class="size-3.5" />
    <span>{t("common.new")}</span>
  </button>
</div>

<!-- Compact Filters & Search -->
<div class="mb-4 flex flex-wrap items-center gap-2">
  <div class="relative grow sm:max-w-xs">
    <Icon name="search" class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    <input
      type="search"
      placeholder={t("table.searchPlaceholder")}
      bind:value={search}
      class="field w-full pl-8"
    />
  </div>

  {#if platformField && platformCounts.length > 1}
    <div class="relative">
      <select bind:value={platformFilter} class="field appearance-none pr-7">
        <option value="">{t("table.allPlatforms")}</option>
        {#each platformCounts as [p, n] (p)}
          <option value={p}>{p} ({n})</option>
        {/each}
      </select>
      <Icon name="filter" class="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    </div>
  {/if}

  {#if !desktop}
    <div class="relative grow sm:grow-0">
      <select value={sortValue} onchange={(e) => handleMobileSort(e.currentTarget.value)} class="field w-full appearance-none pr-7">
        {#each sortOptions as o (o.v)}
          <option value={o.v}>{o.label}</option>
        {/each}
      </select>
      <Icon name="up" class="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
    </div>
  {/if}
</div>

{#if !loaded}
  <div class="card py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
    <Icon name="dot" class="size-3.5 animate-spin text-indigo-400" />
    <span>{t("table.loading")}</span>
  </div>
{:else if rows.length === 0}
  <div class="card py-12 text-center text-xs text-slate-400">
    <p class="font-medium text-slate-700 dark:text-slate-300">{t("table.emptyTitle", { title: t(cfg.titleKey) })}</p>
    <p class="mt-1 text-slate-500">{t("table.emptyHint")}</p>
  </div>
{:else if filteredRows.length === 0}
  <div class="card py-8 text-center text-xs text-slate-400">
    <span>{t("table.noResults")}</span>
    <button type="button" class="ml-2 font-medium text-indigo-600 dark:text-indigo-400 hover:underline" onclick={() => { search = ""; platformFilter = ""; }}>
      {t("table.resetFilters")}
    </button>
  </div>
{:else if desktop}
  <!-- Desktop Table View -->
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
                <span>{t(f.labelKey)}</span>
                {#if sortKey === f.key}
                  <Icon name={sortDir === 1 ? "up" : "down"} class="size-3 text-indigo-600 dark:text-indigo-400" />
                {/if}
              </button>
            </th>
          {/each}
          <th class="w-16 px-2 py-2 text-right"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
        {#each filteredRows as r (r.id)}
          <tr
            class="group transition-colors duration-100 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] {dragId === r.id ? 'opacity-30' : ''} {overId === r.id && dragId != null && dragId !== r.id ? 'bg-indigo-500/10' : ''}"
            draggable={reorderable}
            ondragstart={(e) => { dragId = r.id ?? null; e.dataTransfer?.setData("text/plain", String(r.id)); }}
            ondragover={(e) => { if (dragId != null) { e.preventDefault(); overId = r.id ?? null; } }}
            ondragleave={() => { if (overId === r.id) overId = null; }}
            ondrop={(e) => {
              e.preventDefault();
              if (dragId != null && overId != null) moveDrag(dragId, overId);
              dragId = null; overId = null;
            }}
            ondragend={() => { dragId = null; overId = null; }}
          >
            <!-- Drag Handle -->
            <td class="px-1.5 py-1.5 text-center text-slate-400 dark:text-slate-600">
              {#if reorderable}
                <span class="inline-grid size-5 place-items-center cursor-grab text-slate-400 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-300" title={t("table.dragToReorder")}>
                  <Icon name="drag" class="size-3.5" />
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
                      <Icon name="check" class="size-3 stroke-[2.5]" />
                    {:else}
                      <span class="text-[10px]">•</span>
                    {/if}
                  </button>
                </td>
              {:else if f.key === "name"}
                <td class="px-2.5 py-1.5 font-medium text-slate-900 dark:text-slate-100">
                  <button type="button" class="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition" onclick={() => openEdit(r)}>
                    {r.name}
                  </button>
                </td>
              {:else if f.key === "platform"}
                <td class="px-2.5 py-1.5 whitespace-nowrap">
                  {#if r.platform}
                    <span class="badge badge-platform">{r.platform}</span>
                  {:else}
                    <span class="text-slate-400 dark:text-slate-600">—</span>
                  {/if}
                </td>
              {:else if f.key === "store"}
                <td class="px-2.5 py-1.5 whitespace-nowrap">
                  {#if r.store}
                    <span class="badge badge-neutral">{r.store}</span>
                  {:else}
                    <span class="text-slate-400 dark:text-slate-600">—</span>
                  {/if}
                </td>
              {:else}
                <td class="px-2.5 py-1.5 {f.type === 'number' ? 'text-right tabular-nums font-mono text-slate-700 dark:text-slate-300' : ''} {f.multiline ? 'max-w-56 truncate text-slate-500 dark:text-slate-400' : 'whitespace-nowrap text-slate-700 dark:text-slate-300'} {isEmpty(r[f.key]) ? 'text-slate-400 dark:text-slate-600' : ''}" title={f.multiline ? r[f.key] : undefined}>
                  {formatValue(f, r[f.key])}
                </td>
              {/if}
            {/each}

            <!-- Row Actions -->
            <td class="px-2 py-1.5 text-right whitespace-nowrap">
              <div class="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition">
                {#if cfg.table === "wishlist"}
                  <button type="button" onclick={() => markPurchased(r)} class="btn-icon hover:text-emerald-500" title={t("table.markPurchased")}>
                    <Icon name="check" class="size-3.5" />
                  </button>
                {/if}
                <button type="button" onclick={() => openEdit(r)} class="btn-icon hover:text-indigo-500" title={t("common.edit")}>
                  <Icon name="edit" class="size-3.5" />
                </button>
                <button type="button" onclick={() => remove(r)} class="btn-icon hover:text-rose-500" title={t("common.delete")}>
                  <Icon name="delete" class="size-3.5" />
                </button>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
      {#if priceField}
        <tfoot class="border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.01] dark:bg-white/[0.01] text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <tr>
            <td></td>
            <td class="px-2.5 py-2" colspan={cfg.fields.indexOf(priceField)}>{t("table.totalSpent", { count: filteredRows.length })}</td>
            <td class="px-2.5 py-2 text-right font-mono font-semibold text-slate-900 dark:text-slate-200 tabular-nums">{formatCurrency(filteredTotal)}</td>
            <td colspan={cfg.fields.length - cfg.fields.indexOf(priceField)}></td>
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>
{:else}
  <!-- Mobile Card View -->
  <ul class="space-y-1.5">
    {#each filteredRows as r, i (r.id)}
      <li class="card flex items-center gap-2 p-2.5">
        {#if reorderable}
          <div class="flex flex-col">
            <button type="button" class="btn-icon size-6 disabled:opacity-20" disabled={i === 0} aria-label={t("table.moveUp")} onclick={() => moveRow(r.id, -1)}>
              <Icon name="up" class="size-3" />
            </button>
            <button type="button" class="btn-icon size-6 disabled:opacity-20" disabled={i === filteredRows.length - 1} aria-label={t("table.moveDown")} onclick={() => moveRow(r.id, 1)}>
              <Icon name="down" class="size-3" />
            </button>
          </div>
        {/if}

        <button type="button" class="min-w-0 grow text-left" onclick={() => openEdit(r)}>
          <div class="flex items-baseline justify-between gap-2">
            <span class="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{r.name}</span>
            {#if priceField && r[priceField.key] != null}
              <span class="shrink-0 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(r[priceField.key])}</span>
            {/if}
          </div>

          <div class="mt-1 flex flex-wrap items-center gap-1.5">
            {#if r.platform}
              <span class="badge badge-platform">{r.platform}</span>
            {/if}
            {#if r.store}
              <span class="badge badge-neutral">{r.store}</span>
            {/if}
            {#each boolFields as f (f.key)}
              {#if r[f.key]}
                <span class="badge badge-active">{t(f.labelKey)}</span>
              {/if}
            {/each}
            {#if dateField && r[dateField.key]}
              <span class="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{formatDate(r[dateField.key])}</span>
            {/if}
          </div>

          {#if r.notes}
            <p class="mt-1 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{r.notes}</p>
          {/if}
        </button>

        <div class="flex items-center gap-0.5 shrink-0">
          {#if cfg.table === "wishlist"}
            <button type="button" onclick={() => markPurchased(r)} class="btn-icon hover:text-emerald-500" title={t("table.moveToGames")}>
              <Icon name="check" class="size-3.5" />
            </button>
          {/if}
          <button type="button" onclick={() => remove(r)} class="btn-icon hover:text-rose-500" title={t("common.delete")}>
            <Icon name="delete" class="size-3.5" />
          </button>
        </div>
      </li>
    {/each}
  </ul>

  {#if priceField}
    <div class="mt-3 flex justify-between items-center px-2 text-xs text-slate-500 dark:text-slate-400">
      <span>{t("table.totalItems", { count: filteredRows.length })}</span>
      <span class="font-mono font-semibold text-slate-900 dark:text-slate-200 tabular-nums">{formatCurrency(filteredTotal)}</span>
    </div>
  {/if}
{/if}

<!-- Glassmorphic Modal Dialog -->
<dialog bind:this={dlg} aria-labelledby="{idBase}-title" class="modal-dialog">
  <form onsubmit={save} class="p-4 sm:p-5">
    <div class="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3 mb-4">
      <h3 id="{idBase}-title" class="text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white">
        {editingId != null ? t(cfg.editTitleKey) : t(cfg.newTitleKey)}
      </h3>
      <button type="button" class="btn-icon" aria-label={t("common.close")} onclick={() => dlg.close()}>
        <Icon name="close" class="size-4" />
      </button>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      {#each cfg.fields.filter((f) => f.type !== "bool") as f (f.key)}
        <label class="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 {f.key === 'name' || f.multiline ? 'sm:col-span-2' : ''}">
          <span>{t(f.labelKey)}</span>
          {#if f.key === "name"}
            <!-- svelte-ignore a11y_autofocus -->
            <input type="text" bind:value={form[f.key]} required autofocus autocomplete="off" class="field" />
          {:else if f.key === "store"}
            <input type="text" list="{idBase}-stores" bind:value={form[f.key]} autocomplete="off" placeholder={t("table.storePlaceholder")} class="field" />
          {:else if f.type === "select"}
            <input type="text" list="{idBase}-platforms" bind:value={form[f.key]} autocomplete="off" placeholder={t("table.selectPlaceholder")} class="field" />
          {:else if f.type === "number"}
            <input type="number" inputmode="decimal" step="0.01" min="0" bind:value={form[f.key]} class="field" />
          {:else if f.type === "date"}
            <input type="date" bind:value={form[f.key]} class="field" />
          {:else if f.multiline}
            <textarea bind:value={form[f.key]} rows="2" class="field resize-y"></textarea>
          {:else}
            <input type="text" bind:value={form[f.key]} autocomplete="off" class="field" />
          {/if}
        </label>
      {/each}

      {#if boolFields.length}
        <div class="sm:col-span-2 pt-1">
          <span class="block mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">{t("common.options")}</span>
          <div class="flex flex-wrap gap-2">
            {#each boolFields as f (f.key)}
              <label class="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition border {form[f.key] ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-300' : 'bg-black/[0.02] dark:bg-white/[0.03] border-black/[0.06] dark:border-white/[0.06] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-300'}">
                <input type="checkbox" bind:checked={form[f.key]} class="size-3.5 accent-indigo-500 rounded" />
                <span>{t(f.labelKey)}</span>
              </label>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <div class="flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-4 mt-5">
      {#if editingId != null}
        <button type="button" class="btn btn-danger" onclick={() => { const r = rows.find((x) => x.id === editingId); if (r) remove(r); }}>
          <Icon name="delete" class="size-3.5" />
          <span>{t("common.delete")}</span>
        </button>
      {:else}
        <div></div>
      {/if}
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-secondary" onclick={() => dlg.close()}>{t("common.cancel")}</button>
        <button type="submit" class="btn btn-primary">{t("common.save")}</button>
      </div>
    </div>
  </form>

  <datalist id="{idBase}-platforms">
    {#each platformOptions as p (p)}<option value={p}></option>{/each}
  </datalist>

  <datalist id="{idBase}-stores">
    {#each storeOptions as s (s)}<option value={s}></option>{/each}
  </datalist>
</dialog>
