import { describe, expect, it } from 'vitest';
import { kmToMeters, metersToKm } from './distance';

describe('distances en kilomètres', () => {
  it('lit la virgule et le point, au mètre près', () => {
    expect(kmToMeters('7,5')).toBe(7500);
    expect(kmToMeters(' 10.125 ')).toBe(10125);
    expect(kmToMeters('')).toBeNull();
  });
  it('refuse ce qui n’est pas une distance', () => {
    for (const text of ['0', '-3', 'dix', '7,5 km', '100000'])
      expect(kmToMeters(text)).toBeUndefined();
  });
  it('redonne la même valeur', () => {
    expect(metersToKm(7500)).toBe('7,5');
    expect(kmToMeters(metersToKm(12345))).toBe(12345);
    expect(metersToKm(null)).toBe('');
  });
});
