import { describe, expect, it } from 'vitest';
import { qrModules } from './QrCode';

describe('QR code', () => {
  it('produit une grille carrée avec les trois repères d’angle', () => {
    const g = qrModules('https://myrte.app/invite/axel');
    const n = g.length;
    expect(n).toBeGreaterThanOrEqual(21);
    expect(g.every((row) => row.length === n)).toBe(true);
    expect(g[0]![0]).toBe(true);
    expect(g[0]![n - 1]).toBe(true);
    expect(g[n - 1]![0]).toBe(true);
  });
});
