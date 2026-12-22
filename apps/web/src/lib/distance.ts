/** « 7,5 » ou « 7.5 » km en mètres. `null` si vide, `undefined` si ce n'est pas une distance. */
export function kmToMeters(text: string): number | null | undefined {
  const value = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!value) return null;
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(value)) return undefined;
  const meters = Math.round(Number(value) * 1000);
  return meters >= 1 && meters <= 10_000_000 ? meters : undefined;
}

/** Natation : la distance se compte en mètres ou en longueurs (CDC V2 §3), jamais en kilomètres. */
export function isSwimming(activityLabel: string | null | undefined): boolean {
  return /\b(natation|nage|piscine)\b/i.test(activityLabel ?? '');
}

/** « 1 500 » mètres. Mêmes retours que `kmToMeters`. */
export function readMeters(text: string): number | null | undefined {
  const value = text.replace(/\s/g, '');
  if (!value) return null;
  return /^\d{1,6}$/.test(value) && Number(value) >= 1 ? Number(value) : undefined;
}

/** Distance à lire : « 1 500 m » en natation, « 7,5 km » ailleurs. */
export function distanceText(meters: number, activityLabel?: string | null): string {
  return isSwimming(activityLabel)
    ? `${meters.toLocaleString('fr-FR')}\u00a0m`
    : `${(meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}\u00a0km`;
}

/** Champ de distance illisible : son contenu n'est pas gardé, il faut le dire avant d'envoyer. */
export function unreadDistance(form: HTMLFormElement): HTMLInputElement | null {
  return (
    [...form.querySelectorAll<HTMLInputElement>('input[data-distance]')].find(
      (input) => input.validity.customError,
    ) ?? null
  );
}

/** Mètres en texte de saisie : 7500 devient « 7,5 ». */
export function metersToKm(meters: number | null | undefined): string {
  return meters ? String(meters / 1000).replace('.', ',') : '';
}
