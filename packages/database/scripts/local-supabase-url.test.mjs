import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLocalSupabaseUrl, validateLocalSupabasePair } from './local-supabase-url.mjs';

test('accepts exact loopback Supabase origins', () => {
  for (const host of ['localhost', '127.0.0.1']) {
    assert.equal(parseLocalSupabaseUrl(`http://${host}:54321`).origin, `http://${host}:54321`);
  }
  assert.equal(
    validateLocalSupabasePair('http://127.0.0.1:54321', 'http://localhost:54321'),
    'http://127.0.0.1:54321/',
  );
});

test('rejects remote, wrong port, and deceptive URL variants', () => {
  for (const url of [
    '',
    'not-a-url',
    'https://localhost:54321',
    'http://localhost.example.org:54321',
    'http://localhost:54322',
    'http://user:secret@localhost:54321',
    'http://localhost:54321/api',
    'http://localhost:54321/?x=1',
    'http://localhost:54321/#fragment',
    'http://127.0.0.2:54321',
  ]) {
    assert.throws(() => parseLocalSupabaseUrl(url), Error, url);
    assert.throws(() => validateLocalSupabasePair(url, 'http://localhost:54321'), Error, url);
  }
});

test('rejects a remote configured URL even if active Supabase is local', () => {
  assert.throws(
    () => validateLocalSupabasePair('http://127.0.0.1:54321', 'https://example.supabase.co'),
    /locale/,
  );
});
