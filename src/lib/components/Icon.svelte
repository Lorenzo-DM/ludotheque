<script lang="ts" module>
  const PATHS = {
    // Navigation
    games: "M6 11h4m-2-2v4m5-2h.01m3 0h.01M5 19h14a2 2 0 0 0 1.84-2.75l-1.5-4A2 2 0 0 0 17.5 11h-11a2 2 0 0 0-1.84 1.25l-1.5 4A2 2 0 0 0 5 19Z",
    collectors: "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z M3.27 6.96 12 12.01l8.73-5.05 M12 22.08V12",
    consoles: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm3 4h4m-2-2v4m6-2h2",
    wishlist: "m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
    stats: "M18 20V10M12 20V4M6 20v-6",
    sync: "M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67",
    backup: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8",

    // Themes (sun / moon)
    sun: "M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364-.707-.707M6.343 6.343l-.707-.707m12.728 0-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",
    moon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z",

    // Actions & UI
    edit: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z",
    delete: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
    drag: "M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01",
    up: "m18 15-6-6-6 6",
    down: "m6 9 6 6 6-6",
    add: "M12 5v14M5 12h14",
    check: "M20 6 9 17l-5-5",
    search: "m21 21-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z",
    close: "M18 6 6 18M6 6l12 12",
    copy: "M8 8h12v12H8zM4 16V4h12",
    download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
    upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
    warning: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01",
    shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
    key: "m21 2-2 2m-1.5 1.5L16 7l-1.5-1.5L13 7l1.5 1.5L7 16a4.24 4.24 0 1 1-3-3l7.5-7.5L13 7l-1.5-1.5L13 4l1.5 1.5L16 4l1.5 1.5z",
    filter: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
    dot: "M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0"
  } as const;
  export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
  let { name, class: className = "size-4" }: { name: IconName; class?: string } = $props();
</script>

<svg
  class={className}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={name === "drag" ? 3 : 1.75}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={PATHS[name]} />
</svg>
