// Dark / Light / System theme management persisted in localStorage
export type Theme = "dark" | "light" | "system";

const THEME_KEY = "app-theme";

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light" || saved === "system") return saved;
  return "system";
}

export const currentTheme = $state({
  choice: getInitialTheme(),
  effective: "dark" as "dark" | "light"
});

function updateDocClass() {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effective = currentTheme.choice === "system" ? (prefersDark ? "dark" : "light") : currentTheme.choice;
  currentTheme.effective = effective;

  const html = document.documentElement;
  if (effective === "dark") {
    html.classList.add("dark");
    html.classList.remove("light");
    html.style.colorScheme = "dark";
  } else {
    html.classList.add("light");
    html.classList.remove("dark");
    html.style.colorScheme = "light";
  }

  // Update meta theme-color for the PWA status bar
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", effective === "dark" ? "#06080d" : "#f8fafc");
  }
}

export function setTheme(t: Theme) {
  currentTheme.choice = t;
  localStorage.setItem(THEME_KEY, t);
  updateDocClass();
}

export function toggleTheme() {
  if (currentTheme.effective === "dark") {
    setTheme("light");
  } else {
    setTheme("dark");
  }
}

export function initTheme() {
  updateDocClass();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (currentTheme.choice === "system") updateDocClass();
  });
}
