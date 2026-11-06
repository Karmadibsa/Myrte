import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve(process.cwd(), '.env');

function parseEnv(text) {
  const values = new Map();
  const duplicates = new Set();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const rawKey = line.slice(0, separator).trim();
    const key = rawKey.startsWith('export ') ? rawKey.slice(7).trim() : rawKey;
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (values.has(key)) duplicates.add(key);
    values.set(key, value);
  }
  return { values, duplicates };
}

if (!existsSync(envPath)) {
  console.error(
    '[ERREUR] .env est absent. Copiez .env.example puis renseignez les comptes E2E synthétiques.',
  );
  process.exit(1);
}

const { values, duplicates } = parseEnv(readFileSync(envPath, 'utf8'));
const required = [
  'MYRTE_E2E_EMAIL',
  'MYRTE_E2E_PASSWORD',
  'MYRTE_ADMIN_E2E_EMAIL',
  'MYRTE_ADMIN_E2E_PASSWORD',
];

const sensitiveKeys = [...required, 'VITE_SUPABASE_URL'];
const duplicatedSensitiveKeys = sensitiveKeys.filter((key) => duplicates.has(key));
if (duplicatedSensitiveKeys.length > 0) {
  console.error('[ERREUR] Variables E2E dupliquees dans .env :');
  for (const key of duplicatedSensitiveKeys) console.error(`- ${key}`);
  process.exit(1);
}

// Vite/Playwright can load mode-specific .env files after .env. Refuse
// shadowed E2E settings so preflight and the running app use one source.
const overlayNames = [
  '.env',
  '.env.local',
  '.env.development',
  '.env.development.local',
  '.env.test',
  '.env.test.local',
];
const envLocations = [
  ...overlayNames.filter((name) => name !== '.env').map((name) => name),
  ...['apps/web', 'apps/admin'].flatMap((app) => overlayNames.map((name) => `${app}/${name}`)),
];
for (const filename of envLocations) {
  const overlayPath = resolve(process.cwd(), filename);
  if (!existsSync(overlayPath)) continue;
  const overlay = parseEnv(readFileSync(overlayPath, 'utf8'));
  const shadowed = sensitiveKeys.filter((key) => overlay.values.has(key));
  if (shadowed.length > 0) {
    console.error(
      `[ERREUR] ${filename} redefinit des variables E2E protegees : ${shadowed.join(', ')}`,
    );
    process.exit(1);
  }
}

// Shell variables have precedence over dotenv in Vite. Reject a conflicting
// inherited value before any local test account is provisioned.
for (const key of sensitiveKeys) {
  const inherited = process.env[key];
  if (inherited !== undefined && inherited !== values.get(key)) {
    console.error(`[ERREUR] La variable d'environnement du terminal ${key} differe de .env.`);
    process.exit(1);
  }
}

const missing = required.filter((key) => !(values.get(key) ?? '').trim());

if (missing.length > 0) {
  console.error('[ERREUR] Credentials E2E manquants ou vides :');
  for (const key of missing) console.error(`- ${key}`);
  console.error('Un test Playwright skippe faute de credentials ne valide pas la gate.');
  process.exit(1);
}

const expectedEmails = {
  MYRTE_E2E_EMAIL: 'ptest01@myrte.local',
  MYRTE_ADMIN_E2E_EMAIL: 'research-admin@myrte.local',
};

for (const [key, email] of Object.entries(expectedEmails)) {
  if (values.get(key)?.toLowerCase() !== email) {
    console.error(
      `[ERREUR] ${key} doit être le compte synthétique ${email}, jamais un compte réel.`,
    );
    process.exit(1);
  }
}

for (const key of ['MYRTE_E2E_PASSWORD', 'MYRTE_ADMIN_E2E_PASSWORD']) {
  if ((values.get(key) ?? '').length < 8) {
    console.error(`[ERREUR] ${key} doit contenir au moins 8 caractères.`);
    process.exit(1);
  }
}

const urlValue = values.get('VITE_SUPABASE_URL');
let url;
try {
  url = new URL(urlValue ?? '');
} catch {
  console.error('[ERREUR] VITE_SUPABASE_URL doit être une URL Supabase locale valide.');
  process.exit(1);
}
if (
  url.protocol !== 'http:' ||
  !['localhost', '127.0.0.1'].includes(url.hostname) ||
  url.port !== '54321' ||
  url.username ||
  url.password ||
  url.pathname !== '/' ||
  url.search ||
  url.hash
) {
  console.error(
    '[ERREUR] La gate E2E exige exactement http://localhost:54321 ou http://127.0.0.1:54321 (sans chemin ni credentials).',
  );
  process.exit(1);
}

console.log('Credentials E2E synthétiques présents dans .env.');
