/**
 * Never treat a locally present but unreadable draft as "no draft".
 * A malformed record may still contain the only copy of an unsent attempt.
 * Recreating a fresh form on top of it risks reusing a different idempotency
 * UUID or destroying the original note.
 */
export type LocalDraftRestore<T> =
  | { status: 'absent' }
  | { status: 'restored'; draft: T }
  | { status: 'unreadable' };

export function inspectLocalDraft<T>(
  stored: { kind: string; payload: unknown } | null | undefined,
  expectedKind: string,
  parse: (payload: unknown) => T | null,
  accepts: (draft: T) => boolean = () => true,
): LocalDraftRestore<T> {
  if (!stored) return { status: 'absent' };
  if (stored.kind !== expectedKind) return { status: 'unreadable' };
  try {
    const parsed = parse(stored.payload);
    if (!parsed || !accepts(parsed)) return { status: 'unreadable' };
    return { status: 'restored', draft: parsed };
  } catch {
    return { status: 'unreadable' };
  }
}
