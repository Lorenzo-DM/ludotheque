<script lang="ts">
  import { TABLES, live, activeRows, mergeRows, addNewRows, replaceAllRows, type DbRow, type TableName } from "../db";
  import { exportData, decryptData } from "../crypto";
  import { backupInfo, markBackup, isBackupOverdue } from "../backup-info.svelte";
  import { timeAgo } from "../format";
  import { t, type TranslationKey } from "../i18n.svelte";
  import { toast } from "../toast.svelte";
  import Icon from "./Icon.svelte";

  const cryptoAvailable = typeof crypto !== "undefined" && !!crypto.subtle;

  let passphrase = $state("");
  let mode: "merge" | "replace" = $state("merge");
  let message = $state("");
  let isError = $state(false);
  let busy = $state(false);

  const TABLE_LABEL_KEY: Record<TableName, TranslationKey> = {
    games: "nav.games",
    collectors: "nav.collectors",
    consoles: "nav.consoles",
    wishlist: "nav.wishlist"
  };

  const counts = live(async () => {
    const out: Record<string, number> = {};
    for (const tbl of TABLES) out[tbl] = (await activeRows(tbl)).length;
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
      for (const tbl of TABLES) data[tbl] = await activeRows(tbl);
      const blob = await exportData(data, passphrase || undefined);
      const date = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ludotheque-backup-${date}.${passphrase ? "gcenc" : "json"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      markBackup();
      setStatus(passphrase ? t("backup.statusExportEncrypted") : t("backup.statusExportJson"));
      toast(t("backup.toastExported"), { type: "ok" });
    } catch (err) {
      setStatus(t("backup.statusExportError", { message: (err as Error).message }), true);
    } finally {
      busy = false;
    }
  }

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (mode === "replace" && !confirm(t("backup.confirmReplace"))) return;

    busy = true;
    try {
      const buf = await file.arrayBuffer();
      const name = file.name.toLowerCase();
      let data: any;

      if (/\.(ods|xlsx|xls)$/.test(name)) {
        const { parseWorkbook } = await import("../import-ods");
        data = parseWorkbook(buf);
      } else if (name.endsWith(".gcenc")) {
        if (!passphrase) return setStatus(t("backup.statusNeedPassphrase"), true);
        try {
          data = JSON.parse(await decryptData(buf, passphrase));
        } catch {
          return setStatus(t("backup.statusWrongPassphrase"), true);
        }
      } else {
        data = JSON.parse(new TextDecoder().decode(buf));
      }

      const results: string[] = [];
      for (const tbl of TABLES) {
        const raw = Array.isArray(data?.[tbl]) ? data[tbl] : Array.isArray(data?.[LEGACY_TABLE[tbl]]) ? data[LEGACY_TABLE[tbl]] : [];
        const rows: DbRow[] = raw.map((r: any) => (r && typeof r === "object" ? normalizeRow(r) : r));
        const label = t(TABLE_LABEL_KEY[tbl]).toLowerCase();
        if (mode === "replace") {
          await replaceAllRows(tbl, rows);
          results.push(`${rows.length} ${label}`);
          continue;
        }
        if (!rows.length) continue;
        const withUid = rows.filter((r) => typeof r.uid === "string");
        const withoutUid = rows.filter((r) => typeof r.uid !== "string");
        const merged = withUid.length ? await mergeRows(tbl, withUid) : 0;
        const added = withoutUid.length ? await addNewRows(tbl, withoutUid) : 0;
        if (merged + added) results.push(`${merged + added} ${label}`);
      }
      setStatus(results.length ? t("backup.statusImported", { summary: results.join(", ") }) : t("backup.statusNoNewData"));
      if (results.length) toast(t("backup.toastImported"), { type: "ok" });
    } catch (err) {
      setStatus(t("backup.statusError", { message: (err as Error).message }), true);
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
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">{t("backup.exportTitle")}</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      {t("backup.exportDescPrefix")} <span class="font-mono text-indigo-600 dark:text-indigo-300">AES-256-GCM</span>{t("backup.exportDescSuffix")}
    </p>

    {#if $counts}
      <div class="flex flex-wrap gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
        <span class="badge badge-neutral">{$counts.games} {t("nav.games")}</span>
        <span class="badge badge-neutral">{$counts.collectors} {t("nav.collectors")}</span>
        <span class="badge badge-neutral">{$counts.consoles} {t("nav.consoles")}</span>
        <span class="badge badge-neutral">{$counts.wishlist} {t("nav.wishlist")}</span>
      </div>
    {/if}

    <div class="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs {isBackupOverdue() ? 'bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200' : 'bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.04] dark:border-white/[0.04] text-slate-600 dark:text-slate-400'}">
      <span>{t("backup.lastBackup")} <strong class="text-slate-900 dark:text-slate-200">{timeAgo(backupInfo.last)}</strong></span>
      {#if isBackupOverdue()}
        <span class="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">{t("backup.recommended")}</span>
      {/if}
    </div>

    <div>
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1" for="export-pass">
        {t("backup.passphraseLabel")}
      </label>
      <input
        id="export-pass"
        type="password"
        bind:value={passphrase}
        disabled={!cryptoAvailable}
        autocomplete="new-password"
        placeholder={cryptoAvailable ? t("backup.passphrasePlaceholder") : t("backup.passphraseHttps")}
        class="field w-full"
      />
    </div>

    <button type="button" onclick={exportBackup} disabled={busy} class="btn btn-primary w-full sm:w-auto">
      <Icon name="download" class="size-3.5" />
      <span>{t("backup.exportBtn")}</span>
    </button>
  </section>

  <!-- Import Section -->
  <section class="card space-y-3">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icon name="upload" class="size-4 text-emerald-500 dark:text-emerald-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">{t("backup.importTitle")}</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      {t("backup.importDesc1")}<span class="font-mono text-slate-700 dark:text-slate-300">.ods, .xlsx</span>{t("backup.importDesc2")}<span class="font-mono text-slate-700 dark:text-slate-300">.json</span>{t("backup.importDesc3")}<span class="font-mono text-slate-700 dark:text-slate-300">.gcenc</span>{t("backup.importDesc4")}
    </p>

    <div class="space-y-1.5 text-xs">
      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {mode === 'merge' ? 'bg-black/[0.03] dark:bg-white/[0.04] border-indigo-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={mode} value="merge" class="mt-0.5 accent-indigo-500" />
        <div>
          <span class="font-medium text-slate-900 dark:text-slate-200">{t("backup.modeMergeTitle")}</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">{t("backup.modeMergeDesc")}</p>
        </div>
      </label>

      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {mode === 'replace' ? 'bg-rose-500/[0.06] border-rose-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={mode} value="replace" class="mt-0.5 accent-rose-500" />
        <div>
          <span class="font-medium text-rose-600 dark:text-rose-300">{t("backup.modeReplaceTitle")}</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">{t("backup.modeReplaceDesc")}</p>
        </div>
      </label>
    </div>

    <label class="btn {mode === 'replace' ? 'btn-danger' : 'btn-success'} w-full cursor-pointer sm:w-auto {busy ? 'pointer-events-none opacity-50' : ''}">
      <Icon name="upload" class="size-3.5" />
      <span>{t("backup.selectFile")}</span>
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
