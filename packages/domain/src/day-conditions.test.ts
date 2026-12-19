import { describe, expect, it } from 'vitest';
import { DAY_CONDITIONS, dayConditionsSchema, toggleDayCondition } from './day-conditions';

describe('conditions du jour', () => {
  it('expose la liste fermée du Livrable 2', () => {
    expect(DAY_CONDITIONS.map((item) => item.value)).toEqual([
      'weather',
      'late_work',
      'fatigue',
      'low_motivation',
      'mild_discomfort',
    ]);
  });

  it('refuse une condition inconnue ou un doublon', () => {
    expect(dayConditionsSchema.safeParse(['rain']).success).toBe(false);
    expect(dayConditionsSchema.safeParse(['weather', 'weather']).success).toBe(false);
    expect(dayConditionsSchema.safeParse(['weather', 'fatigue']).success).toBe(true);
  });

  it("bascule une condition en gardant l'ordre canonique", () => {
    expect(toggleDayCondition(['fatigue'], 'weather')).toEqual(['weather', 'fatigue']);
    expect(toggleDayCondition(['weather', 'fatigue'], 'weather')).toEqual(['fatigue']);
  });
});
