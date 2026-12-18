/** Public-facing errors: never pass database, Auth or network error text to the UI. */
export type PublicAction =
  | 'onboarding'
  | 'activity_catalog'
  | 'data_export'
  | 'profile'
  | 'activities'
  | 'privacy'
  | 'notifications'
  | 'session'
  | 'weekly_review'
  | 'study'
  | 'goals'
  | 'social'
  | 'history'
  | 'trends'
  | 'home'
  | 'administration'
  | 'research_export'
  | 'mfa';
export type PublicErrorCode =
  'network' | 'unauthorized' | 'forbidden' | 'conflict' | 'validation' | 'unknown';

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
    status:
      typeof candidate.status === 'number'
        ? candidate.status
        : typeof candidate.status === 'string' && /^\d{3}$/.test(candidate.status)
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
  if (
    status === 409 ||
    code === '40001' ||
    code === '23505' ||
    message.includes('client_request_id_reused_with_different_payload')
  )
    return 'conflict';
  if (code === '23514' || code === '22023' || status === 422) return 'validation';
  if (
    /(?:failed to fetch|networkerror|network request failed|load failed|fetcherror)/i.test(message)
  ) {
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
  onboarding:
    'La connexion a été interrompue. Vos réponses restent dans le formulaire. Vérifiez votre réseau puis réessayez.',
  activity_catalog: 'Impossible de charger les activités. Vérifiez votre connexion puis réessayez.',
  data_export: 'Votre export n’a pas été créé. Vérifiez votre connexion puis réessayez.',
  profile: 'La connexion est interrompue. Vérifiez votre réseau puis réessayez.',
  activities: 'La connexion est interrompue. Vérifiez votre réseau puis réessayez.',
  privacy: 'Vos réglages n’ont pas pu être synchronisés. Vérifiez votre connexion puis réessayez.',
  notifications:
    'Les réglages n’ont pas pu être synchronisés. Vérifiez votre connexion puis réessayez.',
  session: 'La séance n’a pas pu être synchronisée. Vérifiez votre connexion puis réessayez.',
  weekly_review: 'Le bilan n’a pas pu être synchronisé. Vérifiez votre connexion puis réessayez.',
  goals: 'Vos objectifs n’ont pas pu être synchronisés. Vérifiez votre connexion puis réessayez.',
  study: 'La connexion est interrompue. Vérifiez votre réseau puis réessayez.',
  social: 'L’action dans votre Cercle n’a pas abouti. Vérifiez votre connexion puis réessayez.',
  history: 'L’historique n’a pas pu être chargé. Vérifiez votre connexion puis réessayez.',
  trends: 'Les tendances n’ont pas pu être chargées. Vérifiez votre connexion puis réessayez.',
  home: 'Les informations n’ont pas pu être chargées. Vérifiez votre connexion puis réessayez.',
  administration:
    'L’administration ne peut pas communiquer avec le serveur. Vérifiez la connexion puis réessayez.',
  research_export: 'L’export de recherche n’a pas été créé. Vérifiez la connexion puis réessayez.',
  mfa: 'L’authentification renforcée n’a pas pu être vérifiée. Vérifiez la connexion puis réessayez.',
};

const unknownMessages: Record<PublicAction, string> = {
  onboarding:
    'Impossible de terminer la configuration pour le moment. Vos réponses restent dans le formulaire. Vous pouvez réessayer.',
  activity_catalog: 'Impossible de charger les activités pour le moment. Vous pouvez réessayer.',
  data_export: 'Votre export n’a pas été créé. Réessayez dans un instant.',
  profile: 'Impossible de charger ou enregistrer le profil pour le moment. Réessayez.',
  activities: 'Impossible de charger ou enregistrer les activités pour le moment. Réessayez.',
  privacy: 'Impossible de charger ou enregistrer les paramètres de confidentialité. Réessayez.',
  notifications: 'Impossible de modifier les notifications pour le moment. Réessayez.',
  session: 'Impossible de charger ou enregistrer cette séance pour le moment. Réessayez.',
  weekly_review: 'Impossible de charger ou enregistrer ce bilan pour le moment. Réessayez.',
  goals: 'Impossible de charger ou enregistrer vos objectifs pour le moment. Réessayez.',
  study: 'Impossible de terminer cette opération dans l’espace Étude. Réessayez.',
  social: 'Impossible de terminer cette action dans votre Cercle. Réessayez.',
  history: 'Impossible de charger l’historique pour le moment. Réessayez.',
  trends: 'Impossible de charger les tendances pour le moment. Réessayez.',
  home: 'Impossible de charger les informations pour le moment. Réessayez.',
  administration: 'Impossible d’effectuer cette opération d’administration. Réessayez.',
  research_export: 'L’export de recherche n’a pas été créé. Réessayez dans un instant.',
  mfa: 'Impossible de vérifier l’authentification renforcée pour le moment. Réessayez.',
};

export function toPublicActionError(error: unknown, action: PublicAction): PublicActionError {
  const code = classifyPublicError(error);
  if (code === 'network') return { code, message: networkMessages[action] };
  if (code === 'unknown') return { code, message: unknownMessages[action] };
  return { code, message: commonMessages[code] };
}

/** Shortcut for screens that already hold a localized, user-written validation error. */
export function publicErrorMessage(error: unknown, action: PublicAction): string {
  return toPublicActionError(error, action).message;
}
