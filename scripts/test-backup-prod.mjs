import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { decrypt, encrypt, expired, isInside, purgeDir, toRestoreSql } from './backup-prod.mjs';

const phrase = 'une phrase de test assez longue';

test('le chiffrement se relit, et refuse une mauvaise phrase ou un fichier abîmé', () => {
  const file = encrypt(Buffer.from('COPY donnée'), phrase);
  assert.equal(decrypt(file, phrase).toString(), 'COPY donnée');
  assert.equal(file.includes('COPY'), false);
  assert.throws(() => decrypt(file, 'une autre phrase longue'), /wrong_passphrase/);
  file[file.length - 1] ^= 1;
  assert.throws(() => decrypt(file, phrase), /wrong_passphrase_or_damaged/);
  assert.throws(() => decrypt(Buffer.from('autre fichier'), phrase), /not_a_myrte_backup/);
});

test('la restauration vide les tables de Myrte, jamais celles des comptes', () => {
  const sql = toRestoreSql(
    'COPY "auth"."users" ("id") FROM stdin;\n\\.\nCOPY "public"."a" ("x") FROM stdin;\n\\.\nCOPY "private"."b" ("y") FROM stdin;\n',
  );
  assert.match(sql, /^truncate table "public"\."a", "private"\."b" cascade;\n/);
  assert.throws(() => toRestoreSql('rien'), /backup_without_table/);
});

test('seules les sauvegardes Myrte de plus de 30 jours expirent', () => {
  const names = [
    'myrte-2027-01-01T030000Z.sql.enc',
    'myrte-2027-02-20T030000Z.sql.enc',
    'photo-2020-01-01.jpg',
  ];
  assert.deepEqual(expired(names, new Date('2027-03-01T00:00:00Z')), [names[0]]);
});

test('la purge seule ne supprime que les copies trop vieilles', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'myrte-purge-'));
  try {
    const names = [
      'myrte-2027-01-01T030000Z.sql.enc',
      'myrte-2027-02-20T030000Z.sql.enc',
      'notes.txt',
    ];
    for (const n of names) writeFileSync(path.join(dir, n), '');
    assert.equal(purgeDir(dir, new Date('2027-03-01T00:00:00Z')), 1);
    assert.deepEqual(readdirSync(dir).sort(), names.slice(1));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('le dossier du dépôt est reconnu', () => {
  assert.equal(isInside('/depot', '/depot/sauvegardes'), true);
  assert.equal(isInside('/depot', '/depot'), true);
  assert.equal(isInside('/depot', '/depot-sauvegardes'), false);
});
