<script lang="ts">
  import { onDestroy } from "svelte";
  import Chart, { type ChartConfiguration } from "chart.js/auto";
  import { live, activeRows } from "../db";
  import { byPlatform, getSummary, spendingByYear } from "../stats";
  import { formatCurrency } from "../format";
  import { currentTheme } from "../theme.svelte";
  import { currentLocale, t } from "../i18n.svelte";
  import Icon, { type IconName } from "./Icon.svelte";
  import type { Game, Collector, Console, WishlistItem } from "../types";

  const games = live(() => activeRows<Game>("games"));
  const collectors = live(() => activeRows<Collector>("collectors"));
  const consoles = live(() => activeRows<Console>("consoles"));
  const wishlist = live(() => activeRows<WishlistItem>("wishlist"));

  const gamesArr = $derived($games ?? []);
  const collectorsArr = $derived($collectors ?? []);
  const consolesArr = $derived($consoles ?? []);
  const wishlistArr = $derived($wishlist ?? []);

  const summary = $derived(getSummary(gamesArr, collectorsArr, consolesArr));
  const perPlatform = $derived(byPlatform(gamesArr));
  const perYear = $derived(spendingByYear(gamesArr, collectorsArr, consolesArr));
  const wishlistBudget = $derived(wishlistArr.reduce((s, w) => s + (w.maxPrice ?? 0), 0));
  const pct = (n: number, tot: number) => (tot ? `${Math.round((n / tot) * 100)}%` : "—");

  const kpis: { key: string; label: string; value: string; note?: string; icon: IconName }[] = $derived([
    { key: "games", label: t("stats.kpi.games"), value: String(summary.totalTitles), icon: "games" },
    { key: "collectors", label: t("stats.kpi.collectors"), value: String(summary.totalCollectors), icon: "collectors" },
    { key: "consoles", label: t("stats.kpi.consoles"), value: String(summary.totalConsoles), icon: "consoles" },
    { key: "totalSpent", label: t("stats.kpi.totalSpent"), value: formatCurrency(summary.totalSpend), icon: "stats" },
    { key: "avgPrice", label: t("stats.kpi.avgPrice"), value: formatCurrency(summary.avgPrice), note: t("stats.kpi.avgPriceNote"), icon: "stats" },
    { key: "sealed", label: t("stats.kpi.sealed"), value: String(summary.sealed), note: pct(summary.sealed, summary.totalItems), icon: "shield" },
    { key: "complete", label: t("stats.kpi.complete"), value: String(summary.complete), note: pct(summary.complete, summary.totalItems), icon: "check" },
    { key: "steelbooks", label: t("stats.kpi.steelbooks"), value: String(summary.steelbook), icon: "shield" },
    { key: "gifts", label: t("stats.kpi.gifts"), value: String(summary.gifts), icon: "dot" },
    { key: "wishlist", label: t("stats.kpi.wishlist"), value: String(wishlistArr.length), note: wishlistBudget ? t("stats.kpi.wishlistBudget", { amount: formatCurrency(wishlistBudget) }) : undefined, icon: "wishlist" }
  ]);

  const isDark = $derived(currentTheme.effective === "dark");
  const textColor = $derived(isDark ? "#94a3b8" : "#475569");
  const borderColor = $derived(isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)");

  const chartColor = (i: number) => `hsl(${(235 + i * 137.508) % 360} 70% 62%)`;
  const currencyTooltip = { callbacks: { label: (c: any) => ` ${c.dataset.label ?? c.label}: ${formatCurrency(c.parsed.y ?? c.parsed)}` } };

  let canvasDist: HTMLCanvasElement | undefined = $state();
  let canvasSpend: HTMLCanvasElement | undefined = $state();
  let canvasYear: HTMLCanvasElement | undefined = $state();
  const charts: Chart[] = [];

  function renderChart(canvas: HTMLCanvasElement | undefined, i: number, config: ChartConfiguration<any>) {
    if (!canvas) return;
    const g = charts[i];
    if (g && g.canvas === canvas) {
      g.data = config.data;
      if (g.options?.scales?.x) (g.options.scales.x as any).grid = { ...config.options?.scales?.x?.grid };
      if (g.options?.scales?.y) (g.options.scales.y as any).grid = { ...config.options?.scales?.y?.grid };
      g.update();
    } else {
      g?.destroy();
      charts[i] = new Chart(canvas, config);
    }
  }

  $effect(() => {
    void currentLocale.value;
    Chart.defaults.color = textColor;
    Chart.defaults.borderColor = borderColor;
    Chart.defaults.font.family = "inherit";

    renderChart(canvasDist, 0, {
      type: "bar",
      data: {
        labels: perPlatform.map((p) => p.platform),
        datasets: [{ label: t("stats.chart.titles"), data: perPlatform.map((p) => p.titles), backgroundColor: perPlatform.map((_, i) => chartColor(i)), borderRadius: 4 }]
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: textColor }, grid: { color: borderColor } },
          y: { grid: { display: false }, ticks: { color: textColor } }
        }
      }
    });
  });

  $effect(() => {
    void currentLocale.value;
    const withSpend = perPlatform.filter((p) => p.spend > 0);
    renderChart(canvasSpend, 1, {
      type: "doughnut",
      data: {
        labels: withSpend.map((p) => p.platform),
        datasets: [{ data: withSpend.map((p) => p.spend), backgroundColor: withSpend.map((p) => chartColor(perPlatform.indexOf(p))), borderWidth: 0 }]
      },
      options: {
        maintainAspectRatio: false,
        cutout: "65%",
        plugins: { legend: { position: "right", labels: { boxWidth: 10, font: { size: 11 }, color: textColor } }, tooltip: currencyTooltip }
      }
    });
  });

  $effect(() => {
    void currentLocale.value;
    renderChart(canvasYear, 2, {
      type: "bar",
      data: {
        labels: perYear.years,
        datasets: [
          { label: t("stats.kpi.games"), data: perYear.games, backgroundColor: "#818cf8", borderRadius: 3 },
          { label: t("stats.kpi.collectors"), data: perYear.collectors, backgroundColor: "#f472b6", borderRadius: 3 },
          { label: t("stats.kpi.consoles"), data: perYear.consoles, backgroundColor: "#34d399", borderRadius: 3 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { labels: { boxWidth: 10, font: { size: 11 }, color: textColor } }, tooltip: currencyTooltip },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: textColor } },
          y: { stacked: true, beginAtZero: true, ticks: { callback: (v: string | number) => formatCurrency(Number(v)), color: textColor }, grid: { color: borderColor } }
        }
      }
    });
  });

  onDestroy(() => charts.forEach((g) => g.destroy()));
</script>

<div class="mb-4 flex items-center justify-between">
  <h2 class="text-sm font-semibold tracking-tight uppercase text-slate-800 dark:text-slate-300">
    {t("stats.title")}
  </h2>
</div>

<!-- Compact High-Contrast KPI Cards -->
<div class="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
  {#each kpis as k (k.key)}
    <div class="card flex flex-col justify-between">
      <div class="flex items-center justify-between text-slate-500 dark:text-slate-400">
        <span class="text-[11px] font-semibold uppercase tracking-wider">{k.label}</span>
        <Icon name={k.icon} class="size-3.5 text-slate-400 dark:text-slate-500" />
      </div>
      <div class="mt-2 text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
        {k.value}
      </div>
      {#if k.note}
        <div class="mt-0.5 text-[10px] text-slate-500 font-medium">{k.note}</div>
      {/if}
    </div>
  {/each}
</div>

{#if gamesArr.length === 0 && collectorsArr.length === 0 && consolesArr.length === 0}
  <div class="card py-12 text-center text-xs text-slate-500">
    {t("stats.empty")}
  </div>
{:else}
  <div class="grid gap-3 lg:grid-cols-2">
    <section class="card">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">{t("stats.chart.titlesByPlatform")}</h3>
      <div class="relative" style="height: {Math.max(180, perPlatform.length * 24 + 30)}px" role="img" aria-label={t("stats.chart.titlesByPlatformAria")}>
        <canvas bind:this={canvasDist}></canvas>
      </div>
    </section>

    <section class="card">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">{t("stats.chart.spendingByPlatform")}</h3>
      <div class="relative h-64" role="img" aria-label={t("stats.chart.spendingByPlatformAria")}>
        <canvas bind:this={canvasSpend}></canvas>
      </div>
    </section>

    {#if perYear.years.length}
      <section class="card lg:col-span-2">
        <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">{t("stats.chart.spendingByYear")}</h3>
        <div class="relative h-64" role="img" aria-label={t("stats.chart.spendingByYearAria")}>
          <canvas bind:this={canvasYear}></canvas>
        </div>
      </section>
    {/if}

    <section class="card overflow-x-auto lg:col-span-2">
      <h3 class="mb-2 text-xs font-semibold tracking-wide text-slate-800 dark:text-slate-300 uppercase">{t("stats.summary.title")}</h3>
      <table class="w-full text-xs">
        <thead class="border-b border-black/[0.06] dark:border-white/[0.06] text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
          <tr>
            <th class="py-2 pr-3 text-left">{t("stats.summary.platform")}</th>
            <th class="px-3 py-2 text-right">{t("stats.summary.titles")}</th>
            <th class="px-3 py-2 text-right">{t("stats.summary.totalSpent")}</th>
            <th class="py-2 pl-3 text-right">{t("stats.summary.avgPrice")}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
          {#each perPlatform as p, i (p.platform)}
            <tr class="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
              <td class="py-1.5 pr-3 flex items-center gap-2">
                <span class="inline-block size-2 rounded-full" style="background: {chartColor(i)}"></span>
                <span class="font-medium text-slate-900 dark:text-slate-200">{p.platform}</span>
              </td>
              <td class="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{p.titles}</td>
              <td class="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(p.spend)}</td>
              <td class="py-1.5 pl-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{p.avgPrice ? formatCurrency(p.avgPrice) : "—"}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  </div>
{/if}
