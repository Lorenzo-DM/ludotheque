// Data dell'ultimo backup esportato, per ricordare di farne uno (iOS può svuotare i dati delle PWA).
const CHIAVE = "ultimo-backup";

export const backupInfo = $state({ ultimo: Number(localStorage.getItem(CHIAVE)) || 0 });

export function segnaBackup() {
  backupInfo.ultimo = Date.now();
  localStorage.setItem(CHIAVE, String(backupInfo.ultimo));
}

export const GIORNI_PROMEMORIA = 30;

export const backupScaduto = () =>
  !backupInfo.ultimo || Date.now() - backupInfo.ultimo > GIORNI_PROMEMORIA * 86_400_000;
