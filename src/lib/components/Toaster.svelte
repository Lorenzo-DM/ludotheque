<script lang="ts">
  import { toasts, dismissToast } from "../toast.svelte";
  import { t } from "../i18n.svelte";
  import Icon from "./Icon.svelte";
</script>

<div
  class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
  aria-live="polite"
>
  {#each toasts as item (item.id)}
    <div
      class="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-lg px-3 py-2 text-xs shadow-xl border glass-panel transition-all
        {item.type === 'error' ? 'border-rose-500/40 text-rose-200 bg-rose-950/80' : item.type === 'ok' ? 'border-emerald-500/40 text-emerald-200 bg-emerald-950/80' : 'border-white/10 text-slate-200'}"
    >
      <Icon name={item.type === "error" ? "warning" : item.type === "ok" ? "check" : "dot"} class="size-3.5 shrink-0 {item.type === 'error' ? 'text-rose-400' : item.type === 'ok' ? 'text-emerald-400' : 'text-indigo-400'}" />
      <span class="grow font-medium leading-tight">{item.text}</span>
      {#if item.action}
        <button
          type="button"
          class="font-semibold text-indigo-300 hover:text-indigo-200 underline underline-offset-2 ml-1"
          onclick={() => { item.action?.fn(); dismissToast(item.id); }}
        >
          {item.action.label}
        </button>
      {/if}
      <button type="button" class="text-slate-400 hover:text-slate-200 ml-1 p-0.5 rounded" aria-label={t("toast.dismiss")} onclick={() => dismissToast(item.id)}>
        <Icon name="close" class="size-3" />
      </button>
    </div>
  {/each}
</div>
