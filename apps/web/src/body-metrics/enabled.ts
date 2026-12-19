/**
 * Le suivi du poids est actif par défaut : le texte de consentement `body-metrics-v1` a été
 * validé par Axel le 19/12/2026. On peut le masquer (retour arrière sans migration) avec
 * VITE_BODY_METRICS_ENABLED=false.
 */
export const BODY_METRICS_ENABLED: boolean = import.meta.env.VITE_BODY_METRICS_ENABLED !== 'false';
