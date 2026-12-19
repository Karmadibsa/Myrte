import type { JSX } from 'react';

export type LoadingStateProps = {
  /** Texte annoncé aux lecteurs d'écran, et affiché tant qu'on n'a pas besoin de squelette. */
  label: string;
  /** Nombre de lignes du squelette. */
  lines?: number;
};

/**
 * Attente d'un chargement, selon les seuils de Nielsen : rien ne s'affiche avant 1 s (pas de flash),
 * puis un squelette qui réserve la place du contenu. Le texte reste dans le DOM dès le début,
 * pour les lecteurs d'écran. Jamais de spinner plein écran.
 */
export function LoadingState({ label, lines = 3 }: LoadingStateProps): JSX.Element {
  return (
    <div className="m-loading" role="status">
      <span className="m-loading-label">{label}</span>
      <span className="m-skel-lines" aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className="m-skel"
            style={{ width: `${index === lines - 1 ? 55 : 100}%` }}
          />
        ))}
      </span>
    </div>
  );
}
