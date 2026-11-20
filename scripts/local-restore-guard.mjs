/**
 * Accept a RESTORED database only. Never let the validator target the active
 * local Supabase database or any non-loopback host.
 *
 * Passwords are kept in process memory and must never be logged.
 */
export function parseLocalRestoreTarget(raw) {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 2048) {
    throw new Error('restore_target_missing_or_oversized');
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('restore_target_invalid_url');
  }
  const name = decodeURIComponent(url.pathname.slice(1));
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1'].includes(url.hostname) ||
    url.port !== '54322' ||
    !/^myrte_restore_[a-z0-9_]{4,40}$/.test(name) ||
    url.search ||
    url.hash ||
    !url.username ||
    !url.password
  ) {
    throw new Error('restore_target_not_isolated_local_database');
  }
  return {
    host: url.hostname,
    port: url.port,
    database: name,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  };
}
