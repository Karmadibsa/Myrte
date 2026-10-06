import { describe, expect, it } from 'vitest';
import {
  feelingScaleSchema,
  planningPrecisionSchema,
  sessionOriginSchema,
  sessionResultSchema,
} from './session';

describe('session domain schemas', () => {
  it('accepts the three planning precision levels', () => {
    expect(planningPrecisionSchema.options).toEqual(['datetime', 'date', 'week']);
  });

  it('keeps spontaneous as a distinct origin/result', () => {
    expect(sessionOriginSchema.parse('spontaneous')).toBe('spontaneous');
    expect(sessionResultSchema.parse('completed_spontaneous')).toBe('completed_spontaneous');
  });

  it('bounds Feeling Scale from -5 to +5', () => {
    expect(feelingScaleSchema.parse(-5)).toBe(-5);
    expect(feelingScaleSchema.parse(5)).toBe(5);
    expect(() => feelingScaleSchema.parse(-6)).toThrow();
    expect(() => feelingScaleSchema.parse(6)).toThrow();
  });
});
