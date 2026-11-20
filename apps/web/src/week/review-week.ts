/**
 * Weekly reviews belong to a calendar week identified by its local Monday.
 * Validate an actual calendar date (not just a YYYY-MM-DD-shaped string)
 * without interpreting the form date as midnight UTC.
 */
export function isValidReviewWeek(value: string, lastAllowedMonday: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !/^\d{4}-\d{2}-\d{2}$/.test(lastAllowedMonday)) {
    return false;
  }
  const candidate = new Date(`${value}T12:00:00`);
  if (!Number.isFinite(candidate.getTime()) || candidate.getDay() !== 1) return false;
  const actual = [
    candidate.getFullYear(),
    String(candidate.getMonth() + 1).padStart(2, '0'),
    String(candidate.getDate()).padStart(2, '0'),
  ].join('-');
  return actual === value && value <= lastAllowedMonday;
}
