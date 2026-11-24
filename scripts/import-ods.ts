// CLI: bun run import:ods [--file percorso.ods] [--fresh]
// Importa il foglio di calcolo nel database del browser? No: questo script CLI
// stampa un riepilogo e genera un file JSON importabile dall'app (tab Backup).
// L'app non è accessibile da Node (IndexedDB vive nel browser), quindi il flusso è:
// ODS -> JSON -> "Importa" nell'app.
import { readFileSync, writeFileSync } from "node:fs";
import { parseWorkbook } from "../src/lib/import-ods";

const args = process.argv.slice(2);
const fileArg = args.indexOf("--file");
const file = fileArg >= 0 ? args[fileArg + 1] : "data/Collezione videoludica.xlsx.ods";

console.log(`Lettura di: ${file}`);
const buf = readFileSync(file);
const dati = parseWorkbook(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

for (const [tab, righe] of Object.entries(dati)) {
  console.log(`  ${tab}: ${righe.length} righe`);
}

const out = "data/import.json";
writeFileSync(out, JSON.stringify({ esportatoIl: new Date().toISOString(), ...dati }, null, 2));
console.log(`\nScritto ${out}. Ora apri l'app -> tab Backup -> "Importa" e seleziona questo file.`);
