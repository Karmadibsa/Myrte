/**
 * Le suivi du poids reste masqué tant que le texte de consentement `body-metrics-v1`
 * n'est pas validé (décision du 19/12/2026). Activer avec VITE_BODY_METRICS_ENABLED=true.
 */
export const BODY_METRICS_ENABLED: boolean = import.meta.env.VITE_BODY_METRICS_ENABLED === 'true';
