/** Brouillon de « Bug ou idée ? », gardé dans l'onglet le temps de la session. */
export const FEEDBACK_DRAFT_KEY = 'myrte.feedback-draft';
export const FEEDBACK_TITLE_KEY = 'myrte.feedback-title';

/** À la déconnexion ou au changement de compte : le texte ne doit pas passer à la personne suivante. */
export function clearFeedbackDraft(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    const target = storage ?? window.sessionStorage;
    target.removeItem(FEEDBACK_DRAFT_KEY);
    target.removeItem(FEEDBACK_TITLE_KEY);
  } catch {
    // Stockage bloqué ou absent : rien n'a pu y être écrit.
  }
}
