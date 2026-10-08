import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

function run(overrides = {}, writeEnv = true) {
  const directory = mkdtempSync(join(tmpdir(), 'myrte-e2e-env-'));
  try {
    const lines = Object.entries({ ...fixture, ...overrides }).map(([key, value]) => `${key}=${value}`);
    if (writeEnv) writeFileSync(resolve(directory, '.env'), lines.join('\n'), 'utf8');
    return spawnSync(process.execPath, [checker], { cwd: directory, encoding: 'utf8' });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('accepts local Supabase and exact synthetic identities', () => {
  assert.equal(run().status, 0);
});

test('rejects production Supabase URL', () => {
  assert.notEqual(run({ VITE_SUPABASE_URL: 'https://example.supabase.co' }).status, 0);
});

test('rejects a non-synthetic web identity', () => {
  assert.notEqual(run({ MYRTE_E2E_EMAIL: 'someone@example.org' }).status, 0);
});

test('rejects a non-synthetic admin identity', () => {
  assert.notEqual(run({ MYRTE_ADMIN_E2E_EMAIL: 'admin@example.org' }).status, 0);
});

test('rejects missing credentials', () => {
  assert.notEqual(run({ MYRTE_E2E_PASSWORD: '' }).status, 0);
});

test('rejects too-short passwords', () => {
  assert.notEqual(run({ MYRTE_ADMIN_E2E_PASSWORD: 'short' }).status, 0);
});

test('rejects an absent .env file', () => {
  const result = run({}, false);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /\.env est absent/);
});
