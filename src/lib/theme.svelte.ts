// Gestione tema Dark / Light / Sistema con persistenza in localStorage
export type Tema = "dark" | "light" | "system";

const CHIAVE_TEMA = "app-theme";

function getTemaIniziale(): Tema {
  const salvato = localStorage.getItem(CHIAVE_TEMA);
  if (salvato === "dark" || salvato === "light" || salvato === "system") return salvato;
  return "system";
}

export const temaAttuale = $state({
  scelta: getTemaIniziale(),
  effettivo: "dark" as "dark" | "light"
});

function aggiornaClasseDoc() {
  const preferisceDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effettivo = temaAttuale.scelta === "system" ? (preferisceDark ? "dark" : "light") : temaAttuale.scelta;
  temaAttuale.effettivo = effettivo;

  const html = document.documentElement;
  if (effettivo === "dark") {
    html.classList.add("dark");
    html.classList.remove("light");
    html.style.colorScheme = "dark";
  } else {
    html.classList.add("light");
    html.classList.remove("dark");
    html.style.colorScheme = "light";
  }

  // Aggiorna meta theme-color per la status bar PWA
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", effettivo === "dark" ? "#06080d" : "#f8fafc");
  }
}

export function impostaTema(t: Tema) {
  temaAttuale.scelta = t;
  localStorage.setItem(CHIAVE_TEMA, t);
  aggiornaClasseDoc();
}

export function alternaTema() {
  if (temaAttuale.effettivo === "dark") {
    impostaTema("light");
  } else {
    impostaTema("dark");
  }
}

export function inizializzaTema() {
  aggiornaClasseDoc();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (temaAttuale.scelta === "system") aggiornaClasseDoc();
  });
}
