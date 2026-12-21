/** Tous les écrans de l'appli. Un écran ajouté au routeur doit être ajouté ici (vérifié par couverture.spec.ts). */
export const PUBLICS = [
  '/connexion',
  '/bienvenue',
  '/inscription',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
  '/liste-attente/quitter',
  '/aide',
  '/mentions-legales',
  '/confidentialite',
  '/cgu',
] as const;

export const PRIVES = [
  '/accueil',
  '/semaine',
  '/seances/spontanee',
  '/seances/:sessionId',
  '/seances/:sessionId/modifier',
  '/suivi',
  '/suivi/historique',
  '/suivi/bilans',
  '/suivi/tendances',
  '/cercle',
  '/cercle/fil',
  '/reglages',
  '/profil',
  '/profil/poids',
  '/parametres/activites',
  '/parametres/confidentialite',
  '/parametres/notifications',
  '/parametres/donnees',
  '/parametres/affichage',
  '/etude',
  '/objectifs',
] as const;

/** Écrans vus seulement dans un état de compte particulier : contrôlés par les tests de tests/e2e. */
export const HORS_TOUR = [
  '/onboarding',
  '/bienvenue/etude',
  '/etude/questionnaire',
  '/cercle/:relationId',
  '/planche',
] as const;
