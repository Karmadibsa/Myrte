import { describe, expect, it } from 'vitest';
import { distanceText, isSwimming, kmToMeters, metersToKm, readMeters } from './distance';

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

describe('distances en natation', () => {
  it('reconnaît la natation, même sous un nom créé par la personne', () => {
    for (const label of ['Natation', 'Piscine du midi', 'Nage en eau libre'])
      expect(isSwimming(label)).toBe(true);
    for (const label of ['Course à pied', 'Nageoire', null]) expect(isSwimming(label)).toBe(false);
  });
  it('lit et écrit des mètres', () => {
    expect(readMeters('1 500')).toBe(1500);
    expect(readMeters('')).toBeNull();
    for (const text of ['0', '1,5', '40 l']) expect(readMeters(text)).toBeUndefined();
    expect(distanceText(1500, 'Natation').replace(/\s/g, ' ')).toBe('1 500 m');
    expect(distanceText(7500, 'Course à pied')).toBe('7,5\u00a0km');
  });
});
