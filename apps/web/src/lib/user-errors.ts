/** Public-facing errors: never pass database, Auth or network error text to the UI. */
export type PublicAction = 'onboarding' | 'activity_catalog' | 'data_export';
export type PublicErrorCode = 'network' | 'unauthorized' | 'forbidden' | 'conflict' | 'validation' | 'unknown';

export type PublicActionError = {
  code: PublicErrorCode;
  message: string;
};

function readErrorFields(error: unknown) {
  if (!error || typeof error !== 'object') {
    return { code: '', status: 0, message: '' };
  }

  const candidate = error as Record<string, unknown>;
  return {
    code: typeof candidate.code === 'string' ? candidate.code : '',
    status: typeof candidate.status === 'number'
      ? candidate.status
      : typeof candidate.status === 'string' && /^\\d{3}$/.test(candidate.status)
        ? Number(candidate.status)
        : 0,
    // Used only for matching known transport signatures, never displayed or logged.
    message: typeof candidate.message === 'string' ? candidate.message : '',
  };
}

export function classifyPublicError(error: unknown): PublicErrorCode {
  const { code, status, message } = readErrorFields(error);
  if (status === 401 || code === 'PGRST301') return 'unauthorized';
  if (status === 403 || code === '42501') return 'forbidden';
  if (status === 409 || code === '40001' || code === '23505'
    || message.includes('client_request_id_reused_with_different_payload')) return 'conflict';
  if (code === '23514' || code === '22023' || status === 422) return 'validation';
  if (/(?:failed to fetch|networkerror|network request failed|load failed|fetcherror)/i.test(message)) {
    return 'network';
  }
  return 'unknown';
}

const commonMessages: Record<Exclude<PublicErrorCode, 'network' | 'unknown'>, string> = {
  unauthorized: 'Votre connexion a expiré. Reconnectez-vous, puis réessayez.',
  forbidden: 'Vous n’avez pas l’autorisation d’effectuer cette action.',
  conflict: 'Ces informations ont changé entre-temps. Vérifiez leur état avant de réessayer.',
  validation: 'Certaines informations ne peuvent pas être enregistrées. Vérifiez vos réponses.',
};

const networkMessages: Record<PublicAction, string> = {
  onboarding: 'La connexion a été interrompue. Vos réponses restent dans le formulaire. Vérifiez votre réseau puis réessayez.',
  activity_catalog: 'Impossible de charger les activités. Vérifiez votre connexion puis réessayez.',
  data_export: 'Votre export n’a pas été créé. Vérifiez votre connexion puis réessayez.',
};

const unknownMessages: Record<PublicAction, string> = {
  onboarding: 'Impossible de terminer la configuration pour le moment. Vos réponses restent dans le formulaire. Vous pouvez réessayer.',
  activity_catalog: 'Impossible de charger les activités pour le moment. Vous pouvez réessayer.',
  data_export: 'Votre export n’a pas été créé. Réessayez dans un instant.',
};

export function toPublicActionError(error: unknown, action: PublicAction): PublicActionError {
  const code = classifyPublicError(error);
  if (code === 'network') return { code, message: networkMessages[action] };
  if (code === 'unknown') return { code, message: unknownMessages[action] };
  return { code, message: commonMessages[code] };
}
