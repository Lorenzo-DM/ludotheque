// CLI: bun run import:ods [--file path/to/file.ods]
// Parses a spreadsheet and generates a JSON file importable from the app (Backup tab).
// IndexedDB lives in the browser, so the CLI workflow is:
// ODS/XLSX -> JSON -> "Import" inside the app.
import { readFileSync, writeFileSync } from "node:fs";
import { parseWorkbook } from "../src/lib/import-ods";

const args = process.argv.slice(2);
const fileArg = args.indexOf("--file");
const file = fileArg >= 0 ? args[fileArg + 1] : "data/collection.ods";

console.log(`Reading: ${file}`);
const buf = readFileSync(file);
const data = parseWorkbook(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

for (const [tab, rows] of Object.entries(data)) {
  console.log(`  ${tab}: ${rows.length} rows`);
}

const out = "data/import.json";
writeFileSync(out, JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2));
console.log(`\nWrote ${out}. Open the app -> Backup tab -> "Import" and select this file.`);
