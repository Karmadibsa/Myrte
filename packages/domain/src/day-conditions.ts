import { z } from 'zod';
import { DAY_CONDITIONS, type DayCondition } from './day-condition-list';

export * from './day-condition-list';

export const dayConditionSchema = z.enum(
  DAY_CONDITIONS.map((item) => item.value) as [DayCondition, ...DayCondition[]],
);

/** Plusieurs conditions possibles pour une même séance, sans doublon. */
export const dayConditionsSchema = z
  .array(dayConditionSchema)
  .max(DAY_CONDITIONS.length)
  .refine((items) => new Set(items).size === items.length, 'Duplicate day conditions');
