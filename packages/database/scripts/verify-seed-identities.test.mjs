import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifySeedIdentities } from './verify-seed-identities.mjs';

const accounts = {
  first: { userId: 'id-1', email: 'ptest01@myrte.local' },
  last: { userId: 'id-2', email: 'ptest02@myrte.local' },
};

test('accepts all existing matching synthetic seeds', async () => {
  const reads = [];
  await verifySeedIdentities(
    {
      async getUserById(id) {
        reads.push(id);
        return {
          data: { user: { id, email: id === 'id-1' ? accounts.first.email : accounts.last.email } },
          error: null,
        };
      },
    },
    accounts,
  );
  assert.deepEqual(reads, ['id-1', 'id-2']);
});

test('rejects missing or mismatched last seed before provisioning begins', async () => {
  for (const invalid of [
    null,
    { id: 'wrong', email: accounts.last.email },
    { id: 'id-2', email: 'other@example.org' },
  ]) {
    const updates = [];
    const admin = {
      async getUserById(id) {
        return {
          data: { user: id === 'id-1' ? { id, email: accounts.first.email } : invalid },
          error: null,
        };
      },
      async updateUserById(id) {
        updates.push(id);
      },
    };
    await assert.rejects(
      verifySeedIdentities(admin, accounts),
      /last: identité synthétique seedée/,
    );
    assert.deepEqual(updates, []);
  }
});

test('rejects Auth lookup errors', async () => {
  await assert.rejects(
    verifySeedIdentities(
      {
        async getUserById() {
          return { data: null, error: new Error('offline') };
        },
      },
      accounts,
    ),
    /identité synthétique seedée/,
  );
});

test('accepts case-insensitive seed emails', async () => {
  await verifySeedIdentities(
    {
      async getUserById(id) {
        const email = id === 'id-1' ? 'PTEST01@MYRTE.LOCAL' : 'PTEST02@MYRTE.LOCAL';
        return { data: { user: { id, email } }, error: null };
      },
    },
    accounts,
  );
});

test('rejects thrown Auth API errors', async () => {
  await assert.rejects(
    verifySeedIdentities(
      {
        async getUserById() {
          throw new Error('connection unavailable');
        },
      },
      accounts,
    ),
    /connection unavailable/,
  );
});

test('rejects malformed or missing Auth emails with a controlled error', async () => {
  for (const email of [null, undefined, 42]) {
    await assert.rejects(
      verifySeedIdentities(
        {
          async getUserById(id) {
            return { data: { user: { id, email } }, error: null };
          },
        },
        accounts,
      ),
      /identité synthétique seedée/,
    );
  }
});
