/**
 * A successful HTTP/RPC transport does not prove the expected read-model
 * envelope was returned. Admin lists must be arrays; null/malformed responses
 * cannot be reported as "zero participants" or an empty study.
 */
export function requireAdminRows<T>(data: unknown): T[] {
  if (!Array.isArray(data)) throw new Error('admin_read_unconfirmed');
  return data as T[];
}

/** Summary RPCs are expected to return zero or one row, never an ambiguous set. */
export function requireAdminSummary<T>(data: unknown): T | null {
  const rows = requireAdminRows<T>(data);
  if (rows.length > 1) throw new Error('admin_summary_ambiguous');
  return rows[0] ?? null;
}
