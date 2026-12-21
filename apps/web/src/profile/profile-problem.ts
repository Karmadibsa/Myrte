export type ProfileTab = 'me' | 'why' | 'pace';
export type ProfileProblem = { tab: ProfileTab; message: string };

type Input = {
  displayName: string;
  socialHandle: string;
  min: string;
  normal: string;
  /** null quand aucun moment habituel n'est défini. */
  reviewTime: string | null;
};

const HANDLE = /^[a-z0-9_-]{3,30}$/;

function rhythm(value: string): number | null {
  if (!/^\d{1,2}$/.test(value.trim())) return null;
  const count = Number(value);
  return count <= 21 ? count : null;
}

/** Première erreur du formulaire, avec le volet à ouvrir pour la corriger. */
export function profileProblem(input: Input): ProfileProblem | null {
  const name = input.displayName.trim();
  if (!name || name.length > 80)
    return { tab: 'me', message: 'Indiquez un nom ou un pseudo de 80 caractères au plus.' };
  const handle = input.socialHandle.trim().toLowerCase();
  if (handle && !HANDLE.test(handle))
    return {
      tab: 'me',
      message:
        'L’identifiant social contient 3 à 30 caractères : lettres sans accent, chiffres, tiret ou tiret bas.',
    };
  const min = rhythm(input.min);
  const normal = rhythm(input.normal);
  if (min === null || normal === null)
    return { tab: 'pace', message: 'Indiquez un nombre de séances entre 0 et 21.' };
  if (min > normal)
    return {
      tab: 'pace',
      message: 'Le minimum réaliste ne peut pas dépasser le rythme normal.',
    };
  if (input.reviewTime !== null && !/^\d{2}:\d{2}/.test(input.reviewTime))
    return { tab: 'pace', message: 'Choisissez l’heure habituelle de votre bilan.' };
  return null;
}
