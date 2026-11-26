// Timestamp of the last exported backup, used to remind users (iOS may evict inactive PWA storage).
const STORAGE_KEY = "last-backup";

export const backupInfo = $state({ last: Number(localStorage.getItem(STORAGE_KEY)) || 0 });

export function markBackup() {
  backupInfo.last = Date.now();
  localStorage.setItem(STORAGE_KEY, String(backupInfo.last));
}

export const REMINDER_DAYS = 30;

export const isBackupOverdue = () =>
  !backupInfo.last || Date.now() - backupInfo.last > REMINDER_DAYS * 86_400_000;
