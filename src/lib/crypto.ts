// JSON backup export/import with optional AES-256-GCM encryption (WebCrypto).
// The passphrase never leaves the device: encrypted files are unreadable without it.

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase) as BufferSource, "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function exportData(data: unknown, passphrase?: string): Promise<Blob> {
  const json = JSON.stringify(data, null, 2);
  if (!passphrase) return new Blob([json], { type: "application/json" });

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(json));

  // format: magic + salt + iv + ciphertext
  const out = new Uint8Array(8 + 16 + 12 + ct.byteLength);
  out.set(new TextEncoder().encode("GCCRYPT1"), 0);
  out.set(salt, 8);
  out.set(iv, 24);
  out.set(new Uint8Array(ct), 36);
  return new Blob([out], { type: "application/octet-stream" });
}

export async function decryptData(buf: ArrayBuffer, passphrase: string): Promise<string> {
  const bytes = new Uint8Array(buf);
  const magic = new TextDecoder().decode(bytes.slice(0, 8));
  if (magic !== "GCCRYPT1") throw new Error("Unencrypted file or unknown format");
  const key = await deriveKey(passphrase, bytes.slice(8, 24));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(24, 36) }, key, bytes.slice(36));
  return new TextDecoder().decode(pt);
}
