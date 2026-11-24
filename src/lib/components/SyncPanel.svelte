<script lang="ts">
  import { avviaSync, stopSync, statoSync, stanzaSalvata } from "../sync.svelte";
  import { nuovoUid } from "../db";
  import { toast } from "../toast.svelte";
  import Icona from "./Icona.svelte";

  let stanza = $state(stanzaSalvata());
  const webrtcDisponibile = typeof RTCPeerConnection !== "undefined" && window.isSecureContext;

  function connetti(e: SubmitEvent) {
    e.preventDefault();
    const s = stanza.trim();
    if (s.length < 8) return toast("Usa un identificativo di almeno 8 caratteri", { tipo: "errore" });
    avviaSync(s).catch((err) => toast(`Errore sync: ${(err as Error).message}`, { tipo: "errore" }));
  }

  function genera() {
    stanza = `room-${nuovoUid().slice(0, 12)}`;
  }

  async function copia() {
    try {
      await navigator.clipboard.writeText(stanza);
      toast("Identificativo copiato negli appunti", { tipo: "ok" });
    } catch {
      toast("Copia manuale richiesta", { tipo: "errore" });
    }
  }
</script>

<div class="mx-auto max-w-xl space-y-3">
  <section class="card space-y-3.5">
    <div class="flex items-center gap-2 border-b border-black/[0.06] dark:border-white/[0.06] pb-2.5">
      <Icona nome="sync" class="size-4 text-indigo-500 dark:text-indigo-400" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Sincronizzazione P2P (WebRTC)</h3>
    </div>

    <p class="text-xs text-slate-600 dark:text-slate-400">
      Connessione diretta peer-to-peer crittografata tra i tuoi dispositivi (PC, smartphone o tablet). Non richiede server centrali né account.
    </p>

    {#if !webrtcDisponibile}
      <div class="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
        <Icona nome="avviso" class="size-4 shrink-0 text-amber-500 dark:text-amber-400 mt-0.5" />
        <span>La sincronizzazione richiede HTTPS o localhost. Su indirizzi IP locali HTTP il browser disabilita WebRTC e WebCrypto.</span>
      </div>
    {/if}

    <form onsubmit={connetti} class="space-y-2">
      <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400" for="stanza">
        Nome Stanza Condivisa (Chiave Segreta)
      </label>
      <div class="flex flex-wrap gap-2">
        <div class="relative grow basis-60">
          <input
            id="stanza"
            bind:value={stanza}
            disabled={statoSync.attivo}
            placeholder="es. collezione-stanza-9f2k"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            class="campo w-full pr-8 font-mono"
          />
          {#if stanza}
            <button type="button" onclick={copia} class="btn-icona absolute top-1/2 right-1 -translate-y-1/2" title="Copia chiave stanza">
              <Icona nome="copia" class="size-3.5" />
            </button>
          {/if}
        </div>

        {#if statoSync.attivo}
          <button type="button" onclick={() => stopSync(true)} class="btn btn-pericolo">
            <span>Disconnetti</span>
          </button>
        {:else}
          <button type="button" onclick={genera} class="btn btn-secondario">
            <span>Genera</span>
          </button>
          <button type="submit" class="btn btn-primario">
            <span>Connetti</span>
          </button>
        {/if}
      </div>
    </form>

    <!-- Barra di stato connessione -->
    <div class="flex items-center gap-2.5 rounded-lg border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02] px-3 py-2 text-xs" role="status">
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

      <span class="text-slate-700 dark:text-slate-300 font-medium">
        {#if !statoSync.attivo}
          Disconnesso (modalità solo locale)
        {:else if statoSync.connessi === 0}
          In ascolto... apri la stessa stanza su un altro dispositivo
        {:else}
          Connesso con {statoSync.connessi} {statoSync.connessi === 1 ? 'dispositivo' : 'dispositivi'}
        {/if}
      </span>

      {#if statoSync.attivo && statoSync.ultimaAttivita}
        <span class="ml-auto font-mono text-[10px] text-slate-500">
          Sync {new Date(statoSync.ultimaAttivita).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </span>
      {/if}
    </div>

    <p class="text-[11px] text-slate-500 leading-relaxed">
      Inserisci lo stesso identico nome stanza sia su PC che su smartphone mentre entrambi hanno l'applicazione aperta. Le modifiche verranno sincronizzate all'istante.
    </p>
  </section>
</div>
