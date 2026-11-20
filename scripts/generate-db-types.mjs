import { spawnSync } from 'node:child_process';
import { renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, 'packages/database/src/database.types.ts');
const result = spawnSync(
  process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
  ['exec', 'supabase', 'gen', 'types', 'typescript', '--local'],
  { cwd: root, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 32 * 1024 * 1024 },
);

if (result.error || result.status !== 0) {
  if (result.stderr) process.stderr.write(result.stderr);
  console.error(
    '[ERREUR] Génération des types Supabase échouée : le fichier existant est conservé.',
  );
  process.exit(1);
}

const generated = result.stdout;
if (
  !/export type Database\s*=\s*\{/.test(generated) ||
  !/(?:"public"|public)\s*:/.test(generated) ||
  generated.length < 1000
) {
  console.error('[ERREUR] Types Supabase incomplets ou invalides : fichier existant conservé.');
  process.exit(1);
}

const temp = `${target}.${process.pid}.tmp`;
try {
  writeFileSync(temp, generated, 'utf8');
  renameSync(temp, target);
} finally {
  try {
    unlinkSync(temp);
  } catch {
    /* already renamed or absent */
  }
}

console.log('Types Supabase générés et remplacés après validation.');
