import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('./check-e2e-env.mjs', import.meta.url));
const fixture = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  MYRTE_E2E_EMAIL: 'ptest01@myrte.local',
  MYRTE_E2E_PASSWORD: 'synthetic-password',
  MYRTE_ADMIN_E2E_EMAIL: 'research-admin@myrte.local',
  MYRTE_ADMIN_E2E_PASSWORD: 'synthetic-admin-password',
};

function run(overrides = {}, writeEnv = true, overlay = null, inherited = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'myrte-e2e-env-'));
  try {
    const lines = Object.entries({ ...fixture, ...overrides }).map(
      ([key, value]) => `${key}=${value}`,
    );
    if (writeEnv) writeFileSync(resolve(directory, '.env'), lines.join('\n'), 'utf8');
    if (overlay) {
      const overlayFile = resolve(directory, overlay.filename);
      mkdirSync(resolve(overlayFile, '..'), { recursive: true });
      writeFileSync(overlayFile, overlay.content, 'utf8');
    }
    const env = { ...process.env };
    for (const key of Object.keys(fixture)) delete env[key];
    return spawnSync(process.execPath, [checker], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...env, ...inherited },
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('accepts local Supabase and exact synthetic identities', () => {
  const result = run();
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Credentials E2E synthétiques présents/);
});

test('rejects production Supabase URL', () => {
  const result = run({ VITE_SUPABASE_URL: 'https://example.supabase.co' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /exige exactement/);
});

test('rejects a non-synthetic web identity', () => {
  const result = run({ MYRTE_E2E_EMAIL: 'someone@example.org' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /MYRTE_E2E_EMAIL doit être le compte synthétique/);
});

test('rejects a non-synthetic admin identity', () => {
  const result = run({ MYRTE_ADMIN_E2E_EMAIL: 'admin@example.org' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /MYRTE_ADMIN_E2E_EMAIL doit être le compte synthétique/);
});

test('rejects missing credentials', () => {
  const result = run({ MYRTE_E2E_PASSWORD: '' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Credentials E2E manquants/);
});

test('rejects too-short passwords', () => {
  const result = run({ MYRTE_ADMIN_E2E_PASSWORD: 'short' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /MYRTE_ADMIN_E2E_PASSWORD doit contenir au moins 8 caractères/);
});

test('rejects an absent .env file', () => {
  const result = run({}, false);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /\.env est absent/);
});

test('rejects an invalid Supabase URL', () => {
  const result = run({ VITE_SUPABASE_URL: 'not-a-url' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /URL Supabase locale valide/);
});

test('rejects a remote host on plain HTTP', () => {
  const result = run({ VITE_SUPABASE_URL: 'http://example.org:54321' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /exige exactement/);
});

test('rejects a non-Supabase local port', () => {
  const result = run({ VITE_SUPABASE_URL: 'http://localhost:3000' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /exige exactement/);
});

test('rejects URL credentials and unexpected paths', () => {
  for (const url of ['http://user:pass@localhost:54321', 'http://127.0.0.1:54321/other']) {
    const result = run({ VITE_SUPABASE_URL: url });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /exige exactement/);
  }
});

test('rejects duplicate synthetic credentials', () => {
  const result = run({
    MYRTE_E2E_EMAIL: 'ptest01@myrte.local\nMYRTE_E2E_EMAIL=someone@example.org',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Variables E2E dupliquees/);
  assert.match(result.stderr, /MYRTE_E2E_EMAIL/);
});

test('rejects duplicate Supabase URLs even if the last one is local', () => {
  const result = run({
    VITE_SUPABASE_URL: 'https://example.supabase.co\nVITE_SUPABASE_URL=http://127.0.0.1:54321',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Variables E2E dupliquees/);
  assert.match(result.stderr, /VITE_SUPABASE_URL/);
});

test('rejects E2E credentials shadowed by mode-specific env files', () => {
  for (const filename of [
    '.env.local',
    '.env.development',
    '.env.development.local',
    '.env.test',
    '.env.test.local',
  ]) {
    const result = run({}, true, { filename, content: 'MYRTE_E2E_EMAIL=other@example.org' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /redefinit des variables E2E protegees/);
  }
});

test('allows unrelated overrides in local env files', () => {
  const result = run({}, true, { filename: '.env.test.local', content: 'VITE_APP_VERSION=0.1.0' });
  assert.equal(result.status, 0);
});

test('rejects conflicting inherited Supabase URL', () => {
  const result = run({}, true, null, { VITE_SUPABASE_URL: 'https://example.supabase.co' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /variable d'environnement du terminal VITE_SUPABASE_URL/);
});

test('rejects conflicting inherited E2E identity', () => {
  const result = run({}, true, null, { MYRTE_E2E_EMAIL: 'someone@example.org' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /variable d'environnement du terminal MYRTE_E2E_EMAIL/);
});

test('allows inherited E2E variables matching .env', () => {
  const result = run({}, true, null, { VITE_SUPABASE_URL: fixture.VITE_SUPABASE_URL });
  assert.equal(result.status, 0);
});

test('rejects app-local web/admin env files that shadow the E2E database', () => {
  for (const filename of [
    'apps/web/.env',
    'apps/web/.env.development.local',
    'apps/admin/.env',
    'apps/admin/.env.local',
  ]) {
    const result = run({}, true, {
      filename,
      content: 'VITE_SUPABASE_URL=https://example.supabase.co',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /redefinit des variables E2E protegees/);
  }
});

test('allows unrelated app-local overrides', () => {
  const result = run({}, true, {
    filename: 'apps/web/.env.local',
    content: 'VITE_APP_VERSION=0.1.0',
  });
  assert.equal(result.status, 0);
});

test('rejects export-prefixed credentials shadowed by app env files', () => {
  const result = run({}, true, {
    filename: 'apps/web/.env.development.local',
    content: 'export VITE_SUPABASE_URL=https://example.supabase.co',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /redefinit des variables E2E protegees/);
});

test('rejects duplicates using mixed export syntax', () => {
  const result = run({
    MYRTE_E2E_EMAIL: 'ptest01@myrte.local\nexport MYRTE_E2E_EMAIL=someone@example.org',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Variables E2E dupliquees/);
});
