<script lang="ts">
  import { toasts, chiudiToast } from "../toast.svelte";
  import Icona from "./Icona.svelte";
</script>

<div
  class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
  aria-live="polite"
>
  {#each toasts as t (t.id)}
    <div
      class="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-lg px-3 py-2 text-xs shadow-xl border glass-panel transition-all
        {t.tipo === 'errore' ? 'border-rose-500/40 text-rose-200 bg-rose-950/80' : t.tipo === 'ok' ? 'border-emerald-500/40 text-emerald-200 bg-emerald-950/80' : 'border-white/10 text-slate-200'}"
    >
      <Icona nome={t.tipo === 'errore' ? 'avviso' : t.tipo === 'ok' ? 'preso' : 'punto'} class="size-3.5 shrink-0 {t.tipo === 'errore' ? 'text-rose-400' : t.tipo === 'ok' ? 'text-emerald-400' : 'text-indigo-400'}" />
      <span class="grow font-medium leading-tight">{t.testo}</span>
      {#if t.azione}
        <button
          type="button"
          class="font-semibold text-indigo-300 hover:text-indigo-200 underline underline-offset-2 ml-1"
          onclick={() => { t.azione?.fn(); chiudiToast(t.id); }}
        >
          {t.azione.label}
        </button>
      {/if}
      <button type="button" class="text-slate-400 hover:text-slate-200 ml-1 p-0.5 rounded" aria-label="Chiudi notifica" onclick={() => chiudiToast(t.id)}>
        <Icona nome="chiudi" class="size-3" />
      </button>
    </div>
  {/each}
</div>
