/**
 * Défauts déjà connus, en cours de correction. Ils n'empêchent pas une PR de passer ;
 * tout nouveau défaut, lui, la bloque. Retirer la ligne dès que le défaut est corrigé :
 * la liste doit seulement raccourcir.
 */
export type DefautConnu = { ecran: string; motif: RegExp; raison: string };

export const DEFAUTS_CONNUS: DefautConnu[] = [];
