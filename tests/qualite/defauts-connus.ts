/**
 * Défauts déjà connus, en cours de correction. Ils n'empêchent pas une PR de passer ;
 * tout nouveau défaut, lui, la bloque. Retirer la ligne dès que le défaut est corrigé :
 * la liste doit seulement raccourcir.
 */
export type DefautConnu = { ecran: string; motif: RegExp; raison: string };

export const DEFAUTS_CONNUS: DefautConnu[] = [
  {
    ecran: '/connexion',
    motif: /^320 px/,
    raison: 'bouton « Afficher le mot de passe » trop large à 320 px (21/12/2026)',
  },
  {
    ecran: '/inscription',
    motif: /^320 px/,
    raison: 'bouton « Afficher le mot de passe » trop large à 320 px (21/12/2026)',
  },
  {
    ecran: '/suivi/historique',
    motif: /^320 px/,
    raison: 'liste et filtres trop larges à 320 px (21/12/2026)',
  },
  {
    ecran: '/liste-attente/quitter',
    motif: /contraste|color-contrast/,
    raison: 'rouge #b93a28 sur #f8dcd6 : 4,38 au lieu de 4,5 (21/12/2026)',
  },
  {
    ecran: '/profil',
    motif: /Pattern attribute/,
    raison: 'motif de l’identifiant social refusé par les navigateurs récents (21/12/2026)',
  },
];
