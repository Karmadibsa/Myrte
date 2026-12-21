import type { World } from './world';

/** Même forme d'erreur que PostgREST : l'application choisit ses messages d'après `code`. */
export class RpcError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}
export const conflict = () => new RpcError('conflict_or_not_found', '40001');
export const missing = (what: string) => new RpcError(`${what}_not_found`, 'P0002');
export const invalid = (what: string) => new RpcError(what, '23514');

export type Args = Record<string, unknown>;
/** Une fonction de la base : lit ou modifie le monde, puis renvoie ce que la vraie renverrait. */
export type Handler = (world: World, args: Args) => unknown;

export const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
export const textOrNull = (value: unknown): string | null => text(value) || null;
export const numberOrNull = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);
export const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
export const newId = (): string => crypto.randomUUID();
/** Les heures sortent de la base avec les secondes. */
export const clock = (value: unknown): string | null => {
  const raw = textOrNull(value);
  return raw ? `${raw.slice(0, 5)}:00` : null;
};

/** `updated_at` sert de verrou optimiste : deux écritures ne doivent jamais donner le même. */
export function touch(row: { updated_at: string }): void {
  const now = Date.now();
  row.updated_at = new Date(Math.max(now, Date.parse(row.updated_at) + 1)).toISOString();
}
