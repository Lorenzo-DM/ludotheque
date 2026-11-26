<script lang="ts">
  import { TABLES, live, activeRows, mergeRows, addNewRows, replaceAllRows, type DbRow, type TableName } from "../db";
  import { exportData, decryptData } from "../crypto";
  import { backupInfo, markBackup, isBackupOverdue } from "../backup-info.svelte";
  import { timeAgo } from "../format";
  import { toast } from "../toast.svelte";
  import Icon from "./Icon.svelte";

  const cryptoAvailable = typeof crypto !== "undefined" && !!crypto.subtle;

  let passphrase = $state("");
  let mode: "merge" | "replace" = $state("merge");
  let message = $state("");
  let isError = $state(false);
  let busy = $state(false);

  const counts = live(async () => {
    const out: Record<string, number> = {};
    for (const t of TABLES) out[t] = (await activeRows(t)).length;
    return out;
  });

  function setStatus(text: string, err = false) {
    message = text;
    isError = err;
  }

  // Maps legacy Italian backup table/field names into the English schema
  const LEGACY_TABLE: Record<TableName, string> = {
    games: "giochi",
    collectors: "collector",
    consoles: "console",
    wishlist: "wishlist"
  };

  function normalizeRow(r: Record<string, any>): DbRow {
    const out: Record<string, any> = { ...r };
    const mapKey = (from: string, to: string) => {
      if (from in out && !(to in out)) {
        out[to] = out[from];
        delete out[from];
      }
    };
    mapKey("ordine", "order");
    mapKey("eliminato", "deleted");
    mapKey("nome", "name");
    mapKey("piattaforma", "platform");
    mapKey("sigillato", "sealed");
    mapKey("sigillata", "sealed");
    mapKey("completo", "complete");
    mapKey("completa", "complete");
    mapKey("regalo", "gift");
    mapKey("pagato", "paid");
    mapKey("pagata", "paid");
    mapKey("acquistatoIl", "purchasedAt");
    mapKey("acquistataIl", "purchasedAt");
    mapKey("boxata", "boxed");
    mapKey("prezzoMax", "maxPrice");
    mapKey("note", "notes");
    return out as DbRow;
  }

  async function exportBackup() {
    busy = true;
    try {
      const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), version: 2 };
      for (const t of TABLES) data[t] = await activeRows(t);
      const blob = await exportData(data, passphrase || undefined);
      const date = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ludotheque-backup-${date}.${passphrase ? "gcenc" : "json"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      markBackup();
      setStatus(passphrase ? "Encrypted backup exported successfully." : "JSON backup exported.");
      toast("Backup exported", { type: "ok" });
    } catch (err) {
      setStatus(`Export error: ${(err as Error).message}`, true);
    } finally {
      busy = false;
    }
  }

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (mode === "replace" && !confirm("Warning: this will replace all local data and propagate to connected devices. Continue?")) return;

    busy = true;
    try {
      const buf = await file.arrayBuffer();
      const name = file.name.toLowerCase();
      let data: any;

      if (/\.(ods|xlsx|xls)$/.test(name)) {
        const { parseWorkbook } = await import("../import-ods");
        data = parseWorkbook(buf);
      } else if (name.endsWith(".gcenc")) {
        if (!passphrase) return setStatus("Enter the passphrase used to encrypt this file.", true);
        try {
          data = JSON.parse(await decryptData(buf, passphrase));
        } catch {
          return setStatus("Incorrect passphrase or corrupted file.", true);
        }
      } else {
        data = JSON.parse(new TextDecoder().decode(buf));
      }

      const results: string[] = [];
      for (const t of TABLES) {
        const raw = Array.isArray(data?.[t]) ? data[t] : Array.isArray(data?.[LEGACY_TABLE[t]]) ? data[LEGACY_TABLE[t]] : [];
        const rows: DbRow[] = raw.map((r: any) => (r && typeof r === "object" ? normalizeRow(r) : r));
        if (mode === "replace") {
          await replaceAllRows(t, rows);
          results.push(`${rows.length} ${t}`);
          continue;
        }
        if (!rows.length) continue;
        const withUid = rows.filter((r) => typeof r.uid === "string");
        const withoutUid = rows.filter((r) => typeof r.uid !== "string");
        const merged = withUid.length ? await mergeRows(t, withUid) : 0;
        const added = withoutUid.length ? await addNewRows(t, withoutUid) : 0;
        if (merged + added) results.push(`${merged + added} ${t}`);
      }
      setStatus(results.length ? `Imported: ${results.join(", ")}.` : "No new data found in file.");
      if (results.length) toast("Import completed", { type: "ok" });
    } catch (err) {
      setStatus(`Error: ${(err as Error).message}`, true);
    } finally {
      busy = false;
    }
  }
</script>

<div class="mx-auto max-w-xl space-y-3">
  <!-- Export Section -->
  <section class="card space-y-3">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icon name="download" class="size-4 text-indigo-500 dark:text-indigo-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Export Local Backup</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Create a full copy of your local database (plain JSON or encrypted with <span class="font-mono text-indigo-600 dark:text-indigo-300">AES-256-GCM</span>).
    </p>

    {#if $counts}
      <div class="flex flex-wrap gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
        <span class="badge badge-neutral">{$counts.games} Games</span>
        <span class="badge badge-neutral">{$counts.collectors} Collectors</span>
        <span class="badge badge-neutral">{$counts.consoles} Consoles</span>
        <span class="badge badge-neutral">{$counts.wishlist} Wishlist</span>
      </div>
    {/if}

    <div class="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs {isBackupOverdue() ? 'bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200' : 'bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.04] dark:border-white/[0.04] text-slate-600 dark:text-slate-400'}">
      <span>Last backup: <strong class="text-slate-900 dark:text-slate-200">{timeAgo(backupInfo.last)}</strong></span>
      {#if isBackupOverdue()}
        <span class="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">Recommended</span>
      {/if}
    </div>

    <div>
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1" for="export-pass">
        Encryption passphrase (optional)
      </label>
      <input
        id="export-pass"
        type="password"
        bind:value={passphrase}
        disabled={!cryptoAvailable}
        autocomplete="new-password"
        placeholder={cryptoAvailable ? "Leave blank for plain JSON..." : "Encryption requires HTTPS"}
        class="field w-full"
      />
    </div>

    <button type="button" onclick={exportBackup} disabled={busy} class="btn btn-primary w-full sm:w-auto">
      <Icon name="download" class="size-3.5" />
      <span>Export archive</span>
    </button>
  </section>

  <!-- Import Section -->
  <section class="card space-y-3">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icon name="upload" class="size-4 text-emerald-500 dark:text-emerald-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Import Archive</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Supports spreadsheets (<span class="font-mono text-slate-700 dark:text-slate-300">.ods, .xlsx</span>), <span class="font-mono text-slate-700 dark:text-slate-300">.json</span> backups, or encrypted <span class="font-mono text-slate-700 dark:text-slate-300">.gcenc</span> archives.
    </p>

    <div class="space-y-1.5 text-xs">
      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {mode === 'merge' ? 'bg-black/[0.03] dark:bg-white/[0.04] border-indigo-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={mode} value="merge" class="mt-0.5 accent-indigo-500" />
        <div>
          <span class="font-medium text-slate-900 dark:text-slate-200">Merge into database</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Adds missing items and updates only records with newer changes.</p>
        </div>
      </label>

      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {mode === 'replace' ? 'bg-rose-500/[0.06] border-rose-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={mode} value="replace" class="mt-0.5 accent-rose-500" />
        <div>
          <span class="font-medium text-rose-600 dark:text-rose-300">Replace entire archive</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Removes current records and overwrites everything with the file contents.</p>
        </div>
      </label>
    </div>

    <label class="btn {mode === 'replace' ? 'btn-danger' : 'btn-success'} w-full cursor-pointer sm:w-auto {busy ? 'pointer-events-none opacity-50' : ''}">
      <Icon name="upload" class="size-3.5" />
      <span>Select file to import</span>
      <input type="file" accept=".ods,.xlsx,.xls,.json,.gcenc" onchange={importFile} class="sr-only" />
    </label>
  </section>

  {#if message}
    <div class="rounded-lg px-3 py-2 text-xs flex items-center gap-2 {isError ? 'bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300'}">
      <Icon name={isError ? "warning" : "check"} class="size-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  {/if}
</div>
