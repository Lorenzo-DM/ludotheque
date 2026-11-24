// Notifiche brevi (es. "Eliminato · Annulla") mostrate dal componente Toaster.
export interface Toast {
  id: number;
  testo: string;
  tipo: "info" | "ok" | "errore";
  azione?: { label: string; fn: () => void };
}

export const toasts: Toast[] = $state([]);
let prossimo = 0;

export function toast(
  testo: string,
  opts: { tipo?: Toast["tipo"]; azione?: Toast["azione"]; durata?: number } = {}
) {
  const id = ++prossimo;
  toasts.push({ id, testo, tipo: opts.tipo ?? "info", azione: opts.azione });
  setTimeout(() => chiudiToast(id), opts.durata ?? (opts.azione ? 6000 : 3500));
}

export function chiudiToast(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
}
