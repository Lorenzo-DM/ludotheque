// Short notifications (e.g. "Deleted · Undo") displayed by the Toaster component.
export interface Toast {
  id: number;
  text: string;
  type: "info" | "ok" | "error";
  action?: { label: string; fn: () => void };
}

export const toasts: Toast[] = $state([]);
let nextId = 0;

export function toast(
  text: string,
  opts: { type?: Toast["type"]; action?: Toast["action"]; duration?: number } = {}
) {
  const id = ++nextId;
  toasts.push({ id, text, type: opts.type ?? "info", action: opts.action });
  setTimeout(() => dismissToast(id), opts.duration ?? (opts.action ? 6000 : 3500));
}

export function dismissToast(id: number) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i >= 0) toasts.splice(i, 1);
}
