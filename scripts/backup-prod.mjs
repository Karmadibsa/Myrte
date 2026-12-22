/* Sauvegarde chiffrée des données de Myrte (offre gratuite de Supabase : aucune sauvegarde fournie).

     node scripts/backup-prod.mjs create --linked --dir <dossier hors du dépôt>
     node scripts/backup-prod.mjs create --local  --dir <dossier hors du dépôt>
     node scripts/backup-prod.mjs purge --dir <dossier>   supprime seulement les copies trop vieilles
     node scripts/backup-prod.mjs open <fichier.sql.enc>      écrit le SQL de restauration sur la sortie

   - Lecture seule sur la base. Rien n'est jamais écrit en clair sur le disque.
   - Phrase secrète : variable MYRTE_BACKUP_PASSPHRASE, ou demandée au clavier. Perdue, elle rend
     les sauvegardes illisibles.
   - Les sauvegardes de plus de 30 jours du dossier sont supprimées (durée à tenir, RGPD).
   - Ne contient ni les photos, ni les connexions ouvertes (chacun se reconnecte après restauration).
   Procédure complète : docs/operations/BACKUP-RESTORE.md */
import { spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAGIC = Buffer.from('MYRTEBK1');
const MIN_PASSPHRASE = 12;
export const RETENTION_DAYS = 30;
const NAME = /^myrte-(\d{4}-\d{2}-\d{2})T\d{6}Z\.sql\.enc$/;

// Schémas de Myrte et comptes. Exclus : tables techniques d'Auth que le nouveau projet possède déjà,
// et connexions ouvertes (jetons), inutiles à la reprise.
const SCHEMAS = 'auth,public,private';
const EXCLUDED = [
  'auth.schema_migrations',
  'auth.sessions',
  'auth.refresh_tokens',
  'auth.mfa_amr_claims',
  'auth.mfa_challenges',
  'auth.one_time_tokens',
  'auth.flow_state',
  'auth.audit_log_entries',
].join(',');

const key = (passphrase, salt) => scryptSync(passphrase, salt, 32, { N: 2 ** 15, maxmem: 2 ** 26 });

export function encrypt(plain, passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(passphrase, salt), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
}

export function decrypt(file, passphrase) {
  if (!file.subarray(0, 8).equals(MAGIC)) throw new Error('not_a_myrte_backup');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key(passphrase, file.subarray(8, 24)),
    file.subarray(24, 36),
  );
  decipher.setAuthTag(file.subarray(36, 52));
  try {
    return Buffer.concat([decipher.update(file.subarray(52)), decipher.final()]);
  } catch {
    throw new Error('wrong_passphrase_or_damaged_file');
  }
}

/** Les migrations remplissent déjà quelques tables : on les vide avant de recharger la sauvegarde. */
export function toRestoreSql(dump) {
  const tables = [...dump.matchAll(/^COPY ("(?:public|private)"\."[^"]+") /gm)].map((m) => m[1]);
  if (tables.length === 0) throw new Error('backup_without_table');
  return `truncate table ${tables.join(', ')} cascade;\n${dump}`;
}

export function expired(names, now = new Date()) {
  const limit = now.getTime() - RETENTION_DAYS * 86_400_000;
  return names.filter((n) => {
    const day = NAME.exec(n)?.[1];
    return day !== undefined && Date.parse(`${day}T23:59:59Z`) < limit;
  });
}

export function isInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function askPassphrase() {
  if (process.env.MYRTE_BACKUP_PASSPHRASE) return process.env.MYRTE_BACKUP_PASSPHRASE;
  if (!process.stdin.isTTY) throw new Error('passphrase_missing');
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
    rl.question('Phrase secrète (non affichée) : ', (answer) => {
      rl.close();
      process.stderr.write('\n');
      resolve(answer);
    });
    rl._writeToOutput = () => {};
  });
}

function dump(target) {
  return new Promise((resolve, reject) => {
    const args = ['exec', 'supabase', 'db', 'dump', target, '--data-only', '--use-copy'];
    const child = spawn('pnpm', [...args, '--schema', SCHEMAS, '--exclude', EXCLUDED], {
      cwd: root,
      stdio: ['inherit', 'pipe', 'inherit'],
      shell: process.platform === 'win32',
    });
    const chunks = [];
    child.stdout.on('data', (c) => chunks.push(c));
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error('dump_failed')),
    );
  });
}

function argDir(args) {
  const i = args.indexOf('--dir');
  return i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : '';
}

export function purgeDir(dir, now = new Date()) {
  const old = expired(readdirSync(dir), now);
  for (const name of old) rmSync(path.join(dir, name));
  return old.length;
}

function purge(args) {
  const dir = argDir(args);
  if (!dir || !existsSync(dir)) throw new Error('usage: purge --dir <dossier existant>');
  console.log(`PURGE_OK ${purgeDir(dir)} ancienne(s) sauvegarde(s) supprimée(s)`);
}

async function create(args) {
  const target = args.includes('--linked') ? '--linked' : args.includes('--local') ? '--local' : '';
  const dir = argDir(args);
  if (!target || !dir) throw new Error('usage: create --linked|--local --dir <dossier>');
  if (isInside(root, dir)) throw new Error('backup_dir_must_be_outside_the_repository');

  const passphrase = await askPassphrase();
  if (passphrase.length < MIN_PASSPHRASE) throw new Error('passphrase_too_short');

  const sql = await dump(target);
  const text = sql.toString('utf8');
  toRestoreSql(text);
  if (!text.includes('PostgreSQL database dump complete')) throw new Error('dump_incomplete');

  mkdirSync(dir, { recursive: true });
  const stamp = new Date()
    .toISOString()
    .replace(/\.\d+Z$/, 'Z')
    .replaceAll(':', '');
  const file = path.join(dir, `myrte-${stamp}.sql.enc`);
  writeFileSync(file, encrypt(sql, passphrase), { flag: 'wx', mode: 0o600 });
  // Relire le fichier écrit : une sauvegarde illisible doit se voir tout de suite.
  if (!decrypt(readFileSync(file), passphrase).equals(sql)) throw new Error('verification_failed');
  console.log(`BACKUP_OK ${file} (${purgeDir(dir)} ancienne(s) sauvegarde(s) supprimée(s))`);
}

async function open([file]) {
  if (!file || !existsSync(file)) throw new Error('usage: open <fichier.sql.enc>');
  const sql = decrypt(readFileSync(file), await askPassphrase());
  process.stdout.write(toRestoreSql(sql.toString('utf8')));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  const run = { create, purge, open }[command];
  try {
    if (!run) throw new Error('usage: create | purge | open (voir le début du fichier)');
    await run(args);
  } catch (e) {
    console.error(`BACKUP_FAIL: ${e instanceof Error ? e.message : 'unknown'}`);
    process.exitCode = 1;
  }
}
