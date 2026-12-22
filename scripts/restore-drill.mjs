/* Répétition complète de la restauration, sur la base Supabase LOCALE uniquement.
     node scripts/restore-drill.mjs --reset-local
   Étapes : empreinte de chaque table, sauvegarde chiffrée, base locale reconstruite à vide par les
   migrations (comme un nouveau projet), restauration, comparaison table par table, tests pgTAP.
   La base locale est réinitialisée : ce qu'elle contient est perdu en cas d'échec. */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTAINER = 'supabase_db_myrte-local';
const NOT_SAVED =
  /^auth\.(schema_migrations|sessions|refresh_tokens|mfa_amr_claims|mfa_challenges|one_time_tokens|flow_state|audit_log_entries)$/;

if (!process.argv.includes('--reset-local')) {
  console.error('Usage : node scripts/restore-drill.mjs --reset-local (efface la base locale)');
  process.exit(2);
}

function run(command, args, options = {}) {
  const r = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1e9,
    shell: process.platform === 'win32' && command === 'pnpm',
    ...options,
  });
  if (r.status !== 0) {
    console.error(`RESTORE_DRILL_FAIL: ${command} ${args.slice(0, 3).join(' ')}`);
    console.error((r.stderr || r.stdout || '').slice(-1500));
    process.exit(1);
  }
  return r.stdout;
}
const psql = (input, ...flags) =>
  run(
    'docker',
    ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-XqAt', '-v', 'ON_ERROR_STOP=1', ...flags],
    { input },
  );

/** Nombre de lignes et empreinte du contenu de chaque table, sans jamais afficher une ligne. */
function fingerprint() {
  const tables = psql(
    `select schemaname||'.'||tablename from pg_tables where schemaname in ('auth','public','private') order by 1;`,
  )
    .trim()
    .split('\n')
    .filter((t) => !NOT_SAVED.test(t));
  const rows = psql(
    tables
      .map((t) => {
        const id = t
          .split('.')
          .map((x) => `"${x}"`)
          .join('.');
        return `select '${t}|'||count(*)||'|'||coalesce(md5(string_agg(md5(t::text),'' order by md5(t::text))),'') from ${id} t;`;
      })
      .join('\n'),
  );
  return new Map(
    rows
      .trim()
      .split('\n')
      .map((l) => [l.slice(0, l.indexOf('|')), l.slice(l.indexOf('|') + 1)]),
  );
}

const started = Date.now();
const dir = mkdtempSync(path.join(os.tmpdir(), 'myrte-drill-'));
const env = { ...process.env, MYRTE_BACKUP_PASSPHRASE: randomBytes(24).toString('hex') };
try {
  const before = fingerprint();
  run('node', ['scripts/backup-prod.mjs', 'create', '--local', '--dir', dir], { env });
  const file = path.join(dir, readdirSync(dir)[0]);
  run('pnpm', ['exec', 'supabase', 'db', 'reset', '--local', '--no-seed']);
  const restoring = Date.now();
  psql(run('node', ['scripts/backup-prod.mjs', 'open', file], { env }), '--single-transaction');
  const restoreSeconds = Math.round((Date.now() - restoring) / 1000);
  const after = fingerprint();

  const different = [...before.keys()].filter((t) => before.get(t) !== after.get(t));
  if (different.length || before.size !== after.size) {
    console.error(`RESTORE_DRILL_FAIL: tables différentes : ${different.join(', ')}`);
    process.exitCode = 1;
  } else {
    const tests = run('pnpm', ['exec', 'supabase', 'test', 'db']);
    console.log(
      JSON.stringify(
        {
          verdict: 'RESTORE_DRILL_PASS',
          tables: before.size,
          rows: [...before.values()].reduce((n, v) => n + Number(v.split('|')[0]), 0),
          pgtap: tests.match(/Files=\d+, Tests=\d+/)?.[0],
          restore_seconds: restoreSeconds,
          total_seconds: Math.round((Date.now() - started) / 1000),
        },
        null,
        2,
      ),
    );
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
