export type WeightEntry = { recorded_on: string; value: number };
export type BodyMetricsState = {
  consent: { notice_version: string; granted_at: string } | null;
  entries: WeightEntry[];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Lecture stricte : une enveloppe malformée n'est jamais prise pour « pas de consentement ». */
export function parseBodyMetricsState(value: unknown): BodyMetricsState | null {
  if (!isRecord(value) || !Array.isArray(value.entries)) return null;
  let consent: BodyMetricsState['consent'] = null;
  if (value.consent !== null && value.consent !== undefined) {
    const c = value.consent;
    if (!isRecord(c) || typeof c.notice_version !== 'string' || typeof c.granted_at !== 'string')
      return null;
    consent = { notice_version: c.notice_version, granted_at: c.granted_at };
  }
  const entries: WeightEntry[] = [];
  for (const e of value.entries) {
    if (
      !isRecord(e) ||
      e.metric !== 'weight_kg' ||
      typeof e.recorded_on !== 'string' ||
      typeof e.value !== 'number'
    )
      return null;
    entries.push({ recorded_on: e.recorded_on, value: e.value });
  }
  return { consent, entries };
}

/** Accepte « 72,4 » ou « 72.4 » ; renvoie null hors de 20 à 500 kg. */
export function parseWeightInput(raw: string): number | null {
  const n = Number(raw.trim().replace(',', '.'));
  if (!Number.isFinite(n) || n < 20 || n > 500) return null;
  return Math.round(n * 10) / 10;
}
