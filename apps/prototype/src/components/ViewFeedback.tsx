import type { JSX, ReactNode } from 'react';
import { Button } from '@myrte/ui';

/**
 * Squelette structurel affiché pendant le chargement paresseux d'une vue
 * pour éviter les sauts visuels et indiquer l'attente au lecteur d'écran.
 */
export function ViewSkeleton(): JSX.Element {
  return (
    <div className="proto-skeleton" role="status" aria-label="Chargement de la vue…">
      <div className="proto-skeleton-line proto-skeleton-line--title" />
      <div className="proto-skeleton-card">
        <div className="proto-skeleton-line proto-skeleton-line--short" />
        <div className="proto-skeleton-block" />
      </div>
      <div className="proto-skeleton-card">
        <div className="proto-skeleton-line proto-skeleton-line--medium" />
        <div className="proto-skeleton-line proto-skeleton-line--short" />
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * État vide explicite et non culpabilisant avec piste d'action directe.
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps): JSX.Element {
  return (
    <div className="proto-empty-state">
      {icon ? <div className="proto-empty-state__icon">{icon}</div> : null}
      <h3 className="proto-empty-state__title">{title}</h3>
      <p className="proto-card-text proto-empty-state__desc">{description}</p>
      {actionLabel && onAction ? (
        <div className="proto-empty-state__action">
          <Button type="button" variant="secondary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
