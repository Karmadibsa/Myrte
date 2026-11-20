import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLocalRestoreTarget } from './local-restore-guard.mjs';

test('accepts only a specifically named local restore database', () => {
  const parsed = parseLocalRestoreTarget(
    'postgresql://postgres:synthetic-password@127.0.0.1:54322/myrte_restore_smoke_01',
  );
  assert.deepEqual(parsed, {
    host: '127.0.0.1',
    port: '54322',
    database: 'myrte_restore_smoke_01',
    user: 'postgres',
    password: 'synthetic-password',
  });
});

test('rejects nonlocal, production, primary database and nonstandard ports', () => {
  for (const url of [
    'postgresql://postgres:test@db.example.com:54322/myrte_restore_smoke_01',
    'postgresql://postgres:test@localhost:5432/myrte_restore_smoke_01',
    'postgresql://postgres:test@localhost:54322/postgres',
    'postgresql://postgres:test@localhost:54322/myrte-local',
    'postgresql://postgres:test@localhost:54322/template1',
    'postgresql://postgres:test@localhost:54322/myrte_restore_bad?sslmode=disable',
    'postgresql://postgres:test@localhost:54322/myrte_restore_bad#secret',
    'postgresql://postgres:test@localhost:54322/myrte_restore_/../postgres',
    'postgresql://postgres@localhost:54322/myrte_restore_smoke_01',
    'http://localhost:54322/myrte_restore_smoke_01',
    '',
    null,
    undefined,
  ]) {
    assert.throws(() => parseLocalRestoreTarget(url));
  }
});

test('does not permit a pathname to escape the restore-name restriction', () => {
  assert.throws(() =>
    parseLocalRestoreTarget('postgresql://postgres:test@localhost:54322/myrte_restore_%2Fpostgres'),
  );
});
