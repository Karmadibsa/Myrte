import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateActiveSupabaseStatus } from './validate-active-supabase.mjs';

const url = 'http://127.0.0.1:54321';
const localStatus = (values) => new Map(Object.entries(values));

test('accepts only a CLI-confirmed local API URL and local service key', () => {
  const result = validateActiveSupabaseStatus(
    localStatus({ API_URL: url, SERVICE_ROLE_KEY: 'synthetic-local-key' }),
    'http://localhost:54321',
  );
  assert.deepEqual(result, { url: url + '/', serviceRoleKey: 'synthetic-local-key' });
});

test('rejects missing CLI API_URL even when .env is local', () => {
  assert.throws(
    () =>
      validateActiveSupabaseStatus(localStatus({ SERVICE_ROLE_KEY: 'synthetic-local-key' }), url),
    /API_URL absente/,
  );
});

test('rejects remote CLI API_URL and absent local service key', () => {
  assert.throws(
    () =>
      validateActiveSupabaseStatus(
        localStatus({ API_URL: 'https://example.supabase.co', SERVICE_ROLE_KEY: 'key' }),
        url,
      ),
    /locale/,
  );
  assert.throws(
    () => validateActiveSupabaseStatus(localStatus({ API_URL: url }), url),
    /SERVICE_ROLE_KEY/,
  );
});
