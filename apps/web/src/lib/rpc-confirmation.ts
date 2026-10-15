/** Confirm a one-row PostgREST composite RPC result before claiming success. */
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function confirmedRpcRow(data: unknown): { id: string } | null {
  const row = Array.isArray(data) ? (data.length === 1 ? data[0] : null) : data;
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const id = (row as { id?: unknown }).id;
  return typeof id === 'string' && uuidPattern.test(id)
    ? row as { id: string }
    : null;
}
