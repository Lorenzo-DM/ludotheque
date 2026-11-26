<script lang="ts">
  import { toasts, dismissToast } from "../toast.svelte";
  import Icon from "./Icon.svelte";
</script>

<div
  class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
  aria-live="polite"
>
  {#each toasts as t (t.id)}
    <div
      class="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-lg px-3 py-2 text-xs shadow-xl border glass-panel transition-all
        {t.type === 'error' ? 'border-rose-500/40 text-rose-200 bg-rose-950/80' : t.type === 'ok' ? 'border-emerald-500/40 text-emerald-200 bg-emerald-950/80' : 'border-white/10 text-slate-200'}"
    >
      <Icon name={t.type === "error" ? "warning" : t.type === "ok" ? "check" : "dot"} class="size-3.5 shrink-0 {t.type === 'error' ? 'text-rose-400' : t.type === 'ok' ? 'text-emerald-400' : 'text-indigo-400'}" />
      <span class="grow font-medium leading-tight">{t.text}</span>
      {#if t.action}
        <button
          type="button"
          class="font-semibold text-indigo-300 hover:text-indigo-200 underline underline-offset-2 ml-1"
          onclick={() => { t.action?.fn(); dismissToast(t.id); }}
        >
          {t.action.label}
        </button>
      {/if}
      <button type="button" class="text-slate-400 hover:text-slate-200 ml-1 p-0.5 rounded" aria-label="Dismiss notification" onclick={() => dismissToast(t.id)}>
        <Icon name="close" class="size-3" />
      </button>
    </div>
  {/each}
</div>
