import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { HORS_TOUR, PRIVES, PUBLICS } from './ecrans';

test('chaque écran du routeur est connu du contrôle qualité', () => {
  const source = readFileSync('apps/web/src/app/router.tsx', 'utf8');
  const routes = [...source.matchAll(/path: '(\/[^']+)'/g)].map((m) => m[1]!);
  expect(routes.length, 'aucune route lue : la forme du routeur a changé').toBeGreaterThan(20);
  const connus: string[] = [...PUBLICS, ...PRIVES, ...HORS_TOUR];
  expect(
    routes.filter((r) => !connus.includes(r)),
    'écran nouveau : l’ajouter dans tests/qualite/ecrans.ts',
  ).toEqual([]);
  expect(
    connus.filter((r) => !routes.includes(r)),
    'écran supprimé : le retirer de tests/qualite/ecrans.ts',
  ).toEqual([]);
});
