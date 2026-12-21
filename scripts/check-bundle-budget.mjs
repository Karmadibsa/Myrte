// Budget de poids du bundle initial (CDC V2 §11.5, WWCDB-005).
// Usage : node scripts/check-bundle-budget.mjs <dossier dist> <budget en Ko gzippés>
// Compte les scripts et feuilles de style référencés par index.html (modulepreload compris).
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const [dist, budgetArg] = process.argv.slice(2);
const budgetKb = Number(budgetArg);
if (!dist || !Number.isFinite(budgetKb) || budgetKb <= 0) {
  console.error('Usage : node scripts/check-bundle-budget.mjs <dist> <budget-ko>');
  process.exit(2);
}

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const unique = [...new Set(refs)];
if (unique.length === 0) {
  console.error(`Aucun script ni style trouvé dans ${dist}/index.html`);
  process.exit(2);
}

if (
  unique.some((ref) => readFileSync(join(dist, ref), 'utf8').includes('Missing VITE_SUPABASE_URL'))
) {
  console.error(
    'Appli construite sans VITE_SUPABASE_URL : le compilateur a retiré presque tout le code, la mesure serait fausse.',
  );
  process.exit(2);
}

let total = 0;
for (const ref of unique) {
  const size = gzipSync(readFileSync(join(dist, ref)), { level: 9 }).length;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(8)} Ko gz  ${ref}`);
}
const totalKb = total / 1024;
console.log(`Total initial : ${totalKb.toFixed(1)} Ko gz (budget ${budgetKb} Ko)`);
if (totalKb > budgetKb) {
  console.error(`Budget dépassé de ${(totalKb - budgetKb).toFixed(1)} Ko.`);
  process.exit(1);
}
