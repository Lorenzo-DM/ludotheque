<script lang="ts">
  import { TABELLE, live, righeAttive, unisciRighe, aggiungiNuove, sostituisciTutto, type RigaDb } from "../db";
  import { esporta, decifra } from "../crypto";
  import { backupInfo, segnaBackup, backupScaduto } from "../backup-info.svelte";
  import { tempoFa } from "../format";
  import { toast } from "../toast.svelte";
  import Icona from "./Icona.svelte";

  const cifraturaDisponibile = typeof crypto !== "undefined" && !!crypto.subtle;

  let passphrase = $state("");
  let modalita: "unisci" | "sostituisci" = $state("unisci");
  let messaggio = $state("");
  let errore = $state(false);
  let occupato = $state(false);

  const conteggi = live(async () => {
    const out: Record<string, number> = {};
    for (const t of TABELLE) out[t] = (await righeAttive(t)).length;
    return out;
  });

  function esito(testo: string, err = false) {
    messaggio = testo;
    errore = err;
  }

  async function esportaBackup() {
    occupato = true;
    try {
      const dati: Record<string, unknown> = { esportatoIl: new Date().toISOString(), versione: 2 };
      for (const t of TABELLE) dati[t] = await righeAttive(t);
      const blob = await esporta(dati, passphrase || undefined);
      const data = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `collezione-backup-${data}.${passphrase ? "gcenc" : "json"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      segnaBackup();
      esito(passphrase ? "Backup cifrato esportato con successo." : "Backup JSON esportato.");
      toast("Backup esportato", { tipo: "ok" });
    } catch (err) {
      esito(`Errore esportazione: ${(err as Error).message}`, true);
    } finally {
      occupato = false;
    }
  }

  async function importaFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (modalita === "sostituisci" && !confirm("Attenzione: questa azione sostituirà tutti i dati locali e si propagherà ai dispositivi connessi. Continuare?")) return;

    occupato = true;
    try {
      const buf = await file.arrayBuffer();
      const nome = file.name.toLowerCase();
      let dati: any;

      if (/\.(ods|xlsx|xls)$/.test(nome)) {
        const { parseWorkbook } = await import("../import-ods");
        dati = parseWorkbook(buf);
      } else if (nome.endsWith(".gcenc")) {
        if (!passphrase) return esito("Inserisci la passphrase usata per cifrare questo file.", true);
        try {
          dati = JSON.parse(await decifra(buf, passphrase));
        } catch {
          return esito("Passphrase non corretta o file danneggiato.", true);
        }
      } else {
        dati = JSON.parse(new TextDecoder().decode(buf));
      }

      const risultati: string[] = [];
      for (const t of TABELLE) {
        const righe: RigaDb[] = Array.isArray(dati?.[t]) ? dati[t] : [];
        if (modalita === "sostituisci") {
          await sostituisciTutto(t, righe);
          risultati.push(`${righe.length} ${t}`);
          continue;
        }
        if (!righe.length) continue;
        const conUid = righe.filter((r) => typeof r.uid === "string");
        const senzaUid = righe.filter((r) => typeof r.uid !== "string");
        const unite = conUid.length ? await unisciRighe(t, conUid) : 0;
        const nuove = senzaUid.length ? await aggiungiNuove(t, senzaUid) : 0;
        if (unite + nuove) risultati.push(`${unite + nuove} ${t}`);
      }
      esito(risultati.length ? `Importati: ${risultati.join(", ")}.` : "Nessun dato nuovo nel file.");
      if (risultati.length) toast("Importazione completata", { tipo: "ok" });
    } catch (err) {
      esito(`Errore: ${(err as Error).message}`, true);
    } finally {
      occupato = false;
    }
  }
</script>

<div class="mx-auto max-w-xl space-y-3">
  <!-- Sezione Esporta -->
  <section class="card space-y-3">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icona nome="scarica" class="size-4 text-indigo-500 dark:text-indigo-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Esporta Backup Locale</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Genera una copia completa del database locale (JSON in chiaro o cifrato con algoritmo <span class="font-mono text-indigo-600 dark:text-indigo-300">AES-256-GCM</span>).
    </p>

    {#if $conteggi}
      <div class="flex flex-wrap gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
        <span class="badge badge-neutro">{$conteggi.giochi} Giochi</span>
        <span class="badge badge-neutro">{$conteggi.collector} Collector</span>
        <span class="badge badge-neutro">{$conteggi.console} Console</span>
        <span class="badge badge-neutro">{$conteggi.wishlist} Wishlist</span>
      </div>
    {/if}

    <div class="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs {backupScaduto() ? 'bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200' : 'bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.04] dark:border-white/[0.04] text-slate-600 dark:text-slate-400'}">
      <span>Ultimo salvataggio: <strong class="text-slate-900 dark:text-slate-200">{tempoFa(backupInfo.ultimo)}</strong></span>
      {#if backupScaduto()}
        <span class="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">Consigliato</span>
      {/if}
    </div>

    <div>
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1" for="pass-esporta">
        Passphrase crittografica (opzionale)
      </label>
      <input
        id="pass-esporta"
        type="password"
        bind:value={passphrase}
        disabled={!cifraturaDisponibile}
        autocomplete="new-password"
        placeholder={cifraturaDisponibile ? "Lascia vuoto per JSON leggibile..." : "Crittografia disponibile solo su HTTPS"}
        class="campo w-full"
      />
    </div>

    <button type="button" onclick={esportaBackup} disabled={occupato} class="btn btn-primario w-full sm:w-auto">
      <Icona nome="scarica" class="size-3.5" />
      <span>Esporta archivio</span>
    </button>
  </section>

  <!-- Sezione Importa -->
  <section class="card space-y-3">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icona nome="carica" class="size-4 text-emerald-500 dark:text-emerald-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Importa Archivio</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Supporta fogli di calcolo originali (<span class="font-mono text-slate-700 dark:text-slate-300">.ods, .xlsx</span>), file di backup <span class="font-mono text-slate-700 dark:text-slate-300">.json</span> o archivi cifrati <span class="font-mono text-slate-700 dark:text-slate-300">.gcenc</span>.
    </p>

    <div class="space-y-1.5 text-xs">
      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {modalita === 'unisci' ? 'bg-black/[0.03] dark:bg-white/[0.04] border-indigo-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={modalita} value="unisci" class="mt-0.5 accent-indigo-500" />
        <div>
          <span class="font-medium text-slate-900 dark:text-slate-200">Unisci al database</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Aggiunge elementi mancanti e aggiorna solo i record con modifiche più recenti.</p>
        </div>
      </label>

      <label class="flex cursor-pointer items-start gap-2 rounded-lg p-2 transition border {modalita === 'sostituisci' ? 'bg-rose-500/[0.06] border-rose-500/30' : 'border-transparent'}">
        <input type="radio" bind:group={modalita} value="sostituisci" class="mt-0.5 accent-rose-500" />
        <div>
          <span class="font-medium text-rose-600 dark:text-rose-300">Sostituisci intero archivio</span>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Elimina i record attuali e sovrascrive tutto con il contenuto del file.</p>
        </div>
      </label>
    </div>

    <label class="btn {modalita === 'sostituisci' ? 'btn-pericolo' : 'btn-successo'} w-full cursor-pointer sm:w-auto {occupato ? 'pointer-events-none opacity-50' : ''}">
      <Icona nome="carica" class="size-3.5" />
      <span>Seleziona file da importare</span>
      <input type="file" accept=".ods,.xlsx,.xls,.json,.gcenc" onchange={importaFile} class="sr-only" />
    </label>
  </section>

  {#if messaggio}
    <div class="rounded-lg px-3 py-2 text-xs flex items-center gap-2 {errore ? 'bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300'}">
      <Icona nome={errore ? "avviso" : "preso"} class="size-3.5 shrink-0" />
      <span>{messaggio}</span>
    </div>
  {/if}
</div>
