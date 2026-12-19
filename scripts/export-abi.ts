// Kullanım: npx tsx scripts/export-abi.ts <Kontrat> [adres]
// contracts/out/<Kontrat>.sol/<Kontrat>.json -> web/lib/contracts.ts (as const)
// Adres: 2. argüman ya da <KONTRAT_UPPER>_ADDRESS / NEXT_PUBLIC_<UPPER>_ADDRESS env.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const name = process.argv[2];
if (!name) {
  console.error("Kullanım: npx tsx scripts/export-abi.ts <Kontrat> [adres]");
  process.exit(1);
}
const artifact = resolve(root, "contracts/out", `${name}.sol`, `${name}.json`);
if (!existsSync(artifact)) {
  console.error(`Bulunamadı: ${artifact} (önce: cd contracts && forge build)`);
  process.exit(1);
}
const { abi } = JSON.parse(readFileSync(artifact, "utf8"));
const upper = name.toUpperCase();
const address =
  process.argv[3] ??
  process.env[`${upper}_ADDRESS`] ??
  process.env[`NEXT_PUBLIC_${upper}_ADDRESS`] ??
  "0x0000000000000000000000000000000000000000";

const out = resolve(root, "web/lib/contracts.ts");
// Birden fazla kontrat için: mevcut girdileri koru.
let existing: Record<string, { address: string; abi: unknown }> = {};
if (existsSync(out)) {
  const m = readFileSync(out, "utf8").match(/\/\*JSON\*\/([\s\S]*?)\/\*END\*\//);
  if (m) existing = JSON.parse(m[1]);
}
existing[name] = { address, abi };

const body =
  `// scripts/export-abi.ts tarafından üretildi. Elle düzenleme.\n` +
  `export const contracts = /*JSON*/${JSON.stringify(existing, null, 2)}/*END*/ as const;\n`;
writeFileSync(out, body);
console.log(`Yazıldı: ${out} (${name}, ${abi.length} abi girdisi, adres ${address})`);
