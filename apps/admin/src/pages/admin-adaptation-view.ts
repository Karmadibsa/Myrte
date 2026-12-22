import type { AdminAdaptationCounts, AdminAdaptationMetrics } from '@myrte/database';

export function parseAdaptation(value: unknown): AdminAdaptationMetrics {
  const v = value as AdminAdaptationMetrics | null;
  if (!v || typeof v.total?.active_contract !== 'number' || !Array.isArray(v.participants)) {
    throw new Error('admin_adaptation_payload_invalid');
  }
  return v;
}

export function adaptationRows(t: AdminAdaptationCounts) {
  return [
    {
      key: 'adapted',
      label: 'Séances du contrat faites en version adaptée',
      short: 'Adaptées',
      value: t.adapted,
      total: t.active_contract,
      tone: 'adapted',
    },
    {
      key: 'moved',
      label: 'Séances déplacées, puis faites dans la semaine',
      short: 'Faites',
      value: t.moved_done,
      total: t.moved,
      tone: 'planb',
    },
    {
      key: 'plan_b',
      label: 'Plans B activés, puis faits dans la semaine',
      short: 'Faits',
      value: t.plan_b_done,
      total: t.plan_b,
      tone: 'planb',
    },
  ] as const;
}

/** Volume réalisé en séances adaptées. Jamais « grâce à » : le CDC §7.1 l'interdit. */
export function adaptedVolume(t: AdminAdaptationCounts): string {
  if (t.adapted === 0) return 'Aucune séance adaptée pour l’instant.';
  const hours = Math.floor(t.adapted_minutes / 60);
  const minutes = t.adapted_minutes % 60;
  const time = hours > 0 ? `${hours} h ${String(minutes).padStart(2, '0')}` : `${minutes} min`;
  const km = Math.round(t.adapted_meters / 100) / 10;
  return `${time}${km > 0 ? ` et ${km.toLocaleString('fr-FR')} km` : ''} réalisés lors de séances adaptées.`;
}
