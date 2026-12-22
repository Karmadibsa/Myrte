/** « 7,5 » ou « 7.5 » km en mètres. `null` si vide, `undefined` si ce n'est pas une distance. */
export function kmToMeters(text: string): number | null | undefined {
  const value = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!value) return null;
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(value)) return undefined;
  const meters = Math.round(Number(value) * 1000);
  return meters >= 1 && meters <= 10_000_000 ? meters : undefined;
}

/** Mètres en texte de saisie : 7500 devient « 7,5 ». */
export function metersToKm(meters: number | null | undefined): string {
  return meters ? String(meters / 1000).replace('.', ',') : '';
}
