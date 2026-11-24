<script lang="ts">
  import { onDestroy } from "svelte";
  import Chart, { type ChartConfiguration } from "chart.js/auto";
  import { live, righeAttive } from "../db";
  import { perPiattaforma, riepilogo, spesaPerAnno } from "../stats";
  import { euro } from "../format";
  import { temaAttuale } from "../theme.svelte";
  import Icona, { type NomeIcona } from "./Icona.svelte";
  import type { Game, Collector, Console, WishlistItem } from "../types";

  const giochi = live(() => righeAttive<Game>("giochi"));
  const collector = live(() => righeAttive<Collector>("collector"));
  const consoles = live(() => righeAttive<Console>("console"));
  const wishlist = live(() => righeAttive<WishlistItem>("wishlist"));

  const giochiArr = $derived($giochi ?? []);
  const collectorArr = $derived($collector ?? []);
  const consoleArr = $derived($consoles ?? []);
  const wishlistArr = $derived($wishlist ?? []);

  const r = $derived(riepilogo(giochiArr, collectorArr, consoleArr));
  const perPiat = $derived(perPiattaforma(giochiArr));
  const perAnno = $derived(spesaPerAnno(giochiArr, collectorArr, consoleArr));
  const budgetWishlist = $derived(wishlistArr.reduce((s, w) => s + (w.prezzoMax ?? 0), 0));
  const pct = (n: number, tot: number) => (tot ? `${Math.round((n / tot) * 100)}%` : "—");

  const kpis: { label: string; valore: string; nota?: string; icona: NomeIcona }[] = $derived([
    { label: "Giochi", valore: String(r.totaleTitoli), icona: "giochi" },
    { label: "Collector", valore: String(r.totaleCollector), icona: "collector" },
    { label: "Console", valore: String(r.totaleConsole), icona: "console" },
    { label: "Spesa Totale", valore: euro(r.spesaTotale), icona: "stats" },
    { label: "Prezzo Medio", valore: euro(r.prezzoMedio), nota: "su pezzi con prezzo", icona: "stats" },
    { label: "Sigillati", valore: String(r.sigillati), nota: pct(r.sigillati, r.totalePezzi), icona: "scudo" },
    { label: "Completi", valore: String(r.completi), nota: pct(r.completi, r.totalePezzi), icona: "preso" },
    { label: "Steelbook", valore: String(r.steelbook), icona: "scudo" },
    { label: "Regali", valore: String(r.regali), icona: "punto" },
    { label: "Wishlist", valore: String(wishlistArr.length), nota: budgetWishlist ? `budget ${euro(budgetWishlist)}` : undefined, icona: "wishlist" }
  ]);

  const isDark = $derived(temaAttuale.effettivo === "dark");
  const coloreTesto = $derived(isDark ? "#94a3b8" : "#475569");
  const coloreBordo = $derived(isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)");

  const colore = (i: number) => `hsl(${(235 + i * 137.508) % 360} 70% 62%)`;
  const tooltipEuro = { callbacks: { label: (c: any) => ` ${c.dataset.label ?? c.label}: ${euro(c.parsed.y ?? c.parsed)}` } };

  let canvasDist: HTMLCanvasElement | undefined = $state();
  let canvasSpesa: HTMLCanvasElement | undefined = $state();
  let canvasAnno: HTMLCanvasElement | undefined = $state();
  const grafici: Chart[] = [];

  function disegna(canvas: HTMLCanvasElement | undefined, i: number, config: ChartConfiguration<any>) {
    if (!canvas) return;
    const g = grafici[i];
    if (g && g.canvas === canvas) {
      g.data = config.data;
      if (g.options?.scales?.x) (g.options.scales.x as any).grid = { ...config.options?.scales?.x?.grid };
      if (g.options?.scales?.y) (g.options.scales.y as any).grid = { ...config.options?.scales?.y?.grid };
      g.update();
    } else {
      g?.destroy();
      grafici[i] = new Chart(canvas, config);
    }
  }

  $effect(() => {
    Chart.defaults.color = coloreTesto;
    Chart.defaults.borderColor = coloreBordo;
    Chart.defaults.font.family = "inherit";

    disegna(canvasDist, 0, {
      type: "bar",
      data: {
        labels: perPiat.map((p) => p.piattaforma),
        datasets: [{ label: "Titoli", data: perPiat.map((p) => p.titoli), backgroundColor: perPiat.map((_, i) => colore(i)), borderRadius: 4 }]
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: coloreTesto }, grid: { color: coloreBordo } },
          y: { grid: { display: false }, ticks: { color: coloreTesto } }
        }
      }
    });
  });

  $effect(() => {
    const conSpesa = perPiat.filter((p) => p.spesa > 0);
    disegna(canvasSpesa, 1, {
      type: "doughnut",
      data: {
        labels: conSpesa.map((p) => p.piattaforma),
        datasets: [{ data: conSpesa.map((p) => p.spesa), backgroundColor: conSpesa.map((p) => colore(perPiat.indexOf(p))), borderWidth: 0 }]
      },
      options: {
        maintainAspectRatio: false,
        cutout: "65%",
        plugins: { legend: { position: "right", labels: { boxWidth: 10, font: { size: 11 }, color: coloreTesto } }, tooltip: tooltipEuro }
      }
    });
  });

  $effect(() => {
    disegna(canvasAnno, 2, {
      type: "bar",
      data: {
        labels: perAnno.anni,
        datasets: [
          { label: "Giochi", data: perAnno.giochi, backgroundColor: "#818cf8", borderRadius: 3 },
          { label: "Collector", data: perAnno.collector, backgroundColor: "#f472b6", borderRadius: 3 },
          { label: "Console", data: perAnno.console, backgroundColor: "#34d399", borderRadius: 3 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { labels: { boxWidth: 10, font: { size: 11 }, color: coloreTesto } }, tooltip: tooltipEuro },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: coloreTesto } },
          y: { stacked: true, beginAtZero: true, ticks: { callback: (v: string | number) => euro(Number(v)), color: coloreTesto }, grid: { color: coloreBordo } }
        }
      }
    });
  });

  onDestroy(() => grafici.forEach((g) => g.destroy()));
</script>

<div class="mb-4 flex items-center justify-between">
  <h2 class="text-sm font-semibold tracking-tight uppercase text-slate-800 dark:text-slate-300">
    Statistiche & Metriche
  </h2>
</div>

<!-- Schede KPI Compatte ad Alto Contrasto -->
<div class="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
  {#each kpis as k (k.label)}
    <div class="card flex flex-col justify-between">
      <div class="flex items-center justify-between text-slate-500 dark:text-slate-400">
        <span class="text-[11px] font-semibold uppercase tracking-wider">{k.label}</span>
        <Icona nome={k.icona} class="size-3.5 text-slate-400 dark:text-slate-500" />
      </div>
      <div class="mt-2 text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
        {k.valore}
      </div>
      {#if k.nota}
        <div class="mt-0.5 text-[10px] text-slate-500 font-medium">{k.nota}</div>
      {/if}
    </div>
  {/each}
</div>

{#if giochiArr.length === 0 && collectorArr.length === 0 && consoleArr.length === 0}
  <div class="card py-12 text-center text-xs text-slate-500">
    Nessun dato registrato. Aggiungi giochi o importa da Backup per visualizzare i grafici.
  </div>
{:else}
  <div class="grid gap-3 lg:grid-cols-2">
    <section class="card">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">Titoli per piattaforma</h3>
      <div class="relative" style="height: {Math.max(180, perPiat.length * 24 + 30)}px" role="img" aria-label="Grafico titoli per piattaforma">
        <canvas bind:this={canvasDist}></canvas>
      </div>
    </section>

    <section class="card">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">Spesa giochi per piattaforma</h3>
      <div class="relative h-64" role="img" aria-label="Grafico spesa giochi per piattaforma">
        <canvas bind:this={canvasSpesa}></canvas>
      </div>
    </section>

    {#if perAnno.anni.length}
      <section class="card lg:col-span-2">
        <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">Spesa per anno di acquisto</h3>
        <div class="relative h-64" role="img" aria-label="Grafico spesa per anno">
          <canvas bind:this={canvasAnno}></canvas>
        </div>
      </section>
    {/if}

    <section class="card overflow-x-auto lg:col-span-2">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">Riepilogo Piattaforme</h3>
      <table class="w-full text-xs">
        <thead class="border-b border-black/[0.06] dark:border-white/[0.06] text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
          <tr>
            <th class="py-2 pr-3 text-left">Piattaforma</th>
            <th class="px-3 py-2 text-right">Titoli</th>
            <th class="px-3 py-2 text-right">Spesa Totale</th>
            <th class="py-2 pl-3 text-right">Prezzo Medio</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
          {#each perPiat as p, i (p.piattaforma)}
            <tr class="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
              <td class="py-1.5 pr-3 flex items-center gap-2">
                <span class="inline-block size-2 rounded-full" style="background: {colore(i)}"></span>
                <span class="font-medium text-slate-900 dark:text-slate-200">{p.piattaforma}</span>
              </td>
              <td class="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{p.titoli}</td>
              <td class="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{euro(p.spesa)}</td>
              <td class="py-1.5 pl-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{p.prezzoMedio ? euro(p.prezzoMedio) : "—"}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </div>
{/if}
