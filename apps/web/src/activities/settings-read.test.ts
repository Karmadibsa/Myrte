import { describe, expect, it } from 'vitest';
import {
  confirmedNewCustomActivity,
  requireActivityPreferenceRows,
  requireActivitySettingsRows,
} from './settings-read';

const owner = '11111111-1111-4111-8111-111111111111';
const system = {
  id: '22222222-2222-4222-8222-222222222222',
  label: 'Marche',
  is_system: true,
  owner_user_id: null,
  supports_duration: true,
  supports_distance: true,
};
const own = {
  ...system,
  id: '33333333-3333-4333-8333-333333333333',
  label: 'Ma séance adaptée',
  is_system: false,
  owner_user_id: owner,
};

describe('owner scoped activity settings reads', () => {
  it('accepts verified empty results and valid system/owned activities', () => {
    expect(requireActivitySettingsRows([], owner)).toEqual([]);
    expect(requireActivitySettingsRows([system, own], owner)).toHaveLength(2);
    expect(requireActivityPreferenceRows([])).toEqual([]);
  });

  it('never converts a missing transport payload to an empty activities list', () => {
    for (const invalid of [
      undefined,
      null,
      {},
      '[]',
      [null],
      [{ ...system, id: null }],
      [{ ...system, supports_duration: null }],
      [system, system],
      [{ ...system, label: '' }],
    ]) {
      expect(() => requireActivitySettingsRows(invalid, owner)).toThrow(
        'activities_read_unconfirmed',
      );
    }
  });

  it('refuses to display custom activity names belonging to another account', () => {
    expect(() =>
      requireActivitySettingsRows([{ ...own, owner_user_id: 'other-account' }], owner),
    ).toThrow('activities_read_unconfirmed');
    expect(() => requireActivitySettingsRows([{ ...own, is_system: true }], owner)).toThrow(
      'activities_read_unconfirmed',
    );
  });

  it('rejects invalid or duplicate preference rows instead of assuming none', () => {
    const valid = { activity_type_id: system.id, sort_order: 0 };
    expect(requireActivityPreferenceRows([valid])).toEqual([valid]);
    for (const data of [
      null,
      undefined,
      {},
      [{ ...valid, sort_order: '0' }],
      [{ ...valid, sort_order: -1 }],
      [{ ...valid, activity_type_id: null }],
      [valid, valid],
    ]) {
      expect(() => requireActivityPreferenceRows(data)).toThrow(
        'activity_preferences_read_unconfirmed',
      );
    }
  });

  it('confirms creation only for the exact custom activity owner', () => {
    expect(confirmedNewCustomActivity(own, owner)).toBe(own.id);
    expect(confirmedNewCustomActivity(system, owner)).toBeNull();
    expect(confirmedNewCustomActivity({ ...own, owner_user_id: 'other' }, owner)).toBeNull();
    expect(confirmedNewCustomActivity({ id: own.id }, owner)).toBeNull();
    expect(confirmedNewCustomActivity(null, owner)).toBeNull();
  });
});
