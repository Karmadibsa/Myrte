import { ZodError } from 'zod';

export const MAX_OFFLINE_ATTEMPTS = 5;

export type OfflineRetryDecision = {
  retriable: boolean;
  terminal: boolean;
};

export type OfflineThrownFailureDecision = OfflineRetryDecision & {
  lastError: string;
};

export function isRetriableTransportError(message: string) {
  const normalized = message.toLowerCase();
  return (
    normalized.includes('failed to fetch') ||
    normalized.includes('network') ||
    normalized.includes('load failed') ||
    normalized.includes('fetcherror')
  );
}

export function classifyOfflineTransportFailure(
  message: string,
  attemptCount: number,
  maxAttempts = MAX_OFFLINE_ATTEMPTS,
): OfflineRetryDecision {
  const retriable = isRetriableTransportError(message);
  return {
    retriable,
    terminal: !retriable || attemptCount >= maxAttempts,
  };
}

export function classifyThrownOfflineFailure(
  error: unknown,
  attemptCount: number,
  maxAttempts = MAX_OFFLINE_ATTEMPTS,
): OfflineThrownFailureDecision {
  const invalidPayload = error instanceof ZodError;
  const message = error instanceof Error ? error.message : 'offline_mutation_replay_failed';
  const retriable = !invalidPayload && isRetriableTransportError(message);

  return {
    retriable,
    terminal: invalidPayload || !retriable || attemptCount >= maxAttempts,
    // Persist a stable diagnostic code, never arbitrary server/transport text:
    // URLs, tokens and SQL details can otherwise remain in IndexedDB.
    lastError: invalidPayload
      ? 'invalid_offline_payload'
      : retriable
        ? 'network_error'
        : 'offline_mutation_replay_failed',
  };
}

export function isOfflineConflictError(error: { code?: string; message: string }) {
  const normalized = error.message.toLowerCase();
  return (
    error.code === '40001' ||
    normalized.includes('conflict') ||
    normalized.includes('client_request_id_reused_with_different_payload')
  );
}

/** Retry only when the request is known not to have been dispatched. */
export function canRetryOfflineFailure(
  lastError?: string,
  dispatchAttempted?: boolean,
  uncertainServerOutcome?: boolean,
) {
  return (
    dispatchAttempted === false &&
    uncertainServerOutcome === false &&
    Boolean(lastError && isRetriableTransportError(lastError))
  );
}
