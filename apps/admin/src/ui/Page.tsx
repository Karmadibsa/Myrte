import type { ReactNode } from 'react';
import { LoadingState } from '@myrte/ui';
import type { AdminReadPhase } from '../auth/admin-read-state';

type PageProps = {
  /** Identifiant du titre h1, qui nomme la page. */
  id: string;
  title: string;
  /** La question à laquelle la page répond, en une phrase. */
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

/** Gabarit commun : titre posé sur le fond, puis des cartes au même niveau (jamais imbriquées). */
export function Page({ id, title, lead, actions, children }: PageProps) {
  return (
    <article className="page" aria-labelledby={id}>
      <header className="page-head">
        <div className="page-head-text">
          <h1 id={id}>{title}</h1>
          {lead ? <p className="page-lead">{lead}</p> : null}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </header>
      {children}
    </article>
  );
}

type ReadStateProps = {
  phase: AdminReadPhase;
  error: string | null;
  onRetry: () => void;
  /** Annonce pendant l'attente (« Chargement des participants… »). */
  loading: string;
  /** Message si la lecture échoue sans détail. */
  failed: string;
  lines?: number;
};

/** Attente et échec d'une lecture. Ne rend rien quand les données sont prêtes. */
export function ReadState({ phase, error, onRetry, loading, failed, lines = 3 }: ReadStateProps) {
  if (phase === 'loading') return <LoadingState label={loading} lines={lines} />;
  if (phase === 'error') {
    return (
      <div className="read-error">
        <p role="alert">{error ?? failed}</p>
        <button type="button" className="btn line" onClick={onRetry}>
          Réessayer
        </button>
      </div>
    );
  }
  return null;
}

/** Tableau large : il défile dans son cadre, au clavier aussi, sans élargir la page. */
export function TableWrap({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Zone défilante : elle doit pouvoir recevoir le focus pour défiler au clavier.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
