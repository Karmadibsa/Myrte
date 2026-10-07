import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve(process.cwd(), '.env');

function parseEnv(text) {
  const values = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values.set(key, value);
  }
  return values;
}

if (!existsSync(envPath)) {
  console.error('[ERREUR] .env est absent. Copiez .env.example puis renseignez les comptes E2E synthétiques.');
  process.exit(1);
}

const values = parseEnv(readFileSync(envPath, 'utf8'));
const required = [
  'MYRTE_E2E_EMAIL',
  'MYRTE_E2E_PASSWORD',
  'MYRTE_ADMIN_E2E_EMAIL',
  'MYRTE_ADMIN_E2E_PASSWORD',
];

const missing = required.filter((key) => !(values.get(key) ?? '').trim());

if (missing.length > 0) {
  console.error('[ERREUR] Credentials E2E manquants ou vides :');
  for (const key of missing) console.error(`- ${key}`);
  console.error('Un test Playwright skippe faute de credentials ne valide pas la gate.');
  process.exit(1);
}

console.log('Credentials E2E synthétiques présents dans .env.');
