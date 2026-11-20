import { expect, it } from 'vitest';
import { onboardingSchema } from './onboarding';

it('rejects a realistic minimum above normal rhythm', () => {
  expect(
    onboardingSchema.safeParse({
      displayName: 'Test',
      currentSituation: 'restarting',
      realisticMinSessionsPerWeek: 4,
      normalSessionsPerWeek: 2,
      activityTypeIds: [],
    }).success,
  ).toBe(false);
});

it('normalizes a social handle', () => {
  const parsed = onboardingSchema.parse({
    displayName: 'Test',
    socialHandle: '  Myrte_Test ',
    currentSituation: 'starting',
    realisticMinSessionsPerWeek: 1,
    normalSessionsPerWeek: 2,
    activityTypeIds: [],
  });
  expect(parsed.socialHandle).toBe('myrte_test');
});
