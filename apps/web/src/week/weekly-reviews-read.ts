/**
 * Weekly reviews are read with `select('*')` under Supabase RLS.
 * A successful HTTP status without a verified list for the active owner must
 * not authorize an online overwrite or be displayed as "Aucun bilan".
 */
export type WeeklyReviewReadRow = {
  id: string;
  user_id: string;
  week_start: string;
  updated_at: string;
  helped_or_complicated_text: string | null;
  wants_change: 'yes' | 'no' | 'unsure';
};

export function requireOwnWeeklyReviews(data: unknown, ownerId: string): WeeklyReviewReadRow[] {
  if (!ownerId || !Array.isArray(data)) {
    throw new Error('weekly_reviews_read_unconfirmed');
  }
  const weeks = new Set<string>();
  const ids = new Set<string>();
  for (const value of data) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('weekly_reviews_read_unconfirmed');
    }
    const row = value as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      !row.id ||
      ids.has(row.id) ||
      row.user_id !== ownerId ||
      typeof row.week_start !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.week_start) ||
      weeks.has(row.week_start) ||
      typeof row.updated_at !== 'string' ||
      !row.updated_at ||
      (row.helped_or_complicated_text !== null &&
        typeof row.helped_or_complicated_text !== 'string') ||
      !['yes', 'no', 'unsure'].includes(String(row.wants_change))
    ) {
      throw new Error('weekly_reviews_read_unconfirmed');
    }
    ids.add(row.id);
    weeks.add(row.week_start);
  }
  return data as WeeklyReviewReadRow[];
}
