import { Component, type ErrorInfo, type ReactNode } from 'react';
import { MyrteFlower } from '@myrte/ui';

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Garde-fou UI : évite toute page blanche sur erreur inattendue,
 * sans jamais exposer de trace technique ni effacer l'état local.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MYRTE_PROTOTYPE_UI_ERROR', {
      name: error.name,
      componentStack: info.componentStack,
    });
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="mv mv-root"
          style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24 }}
        >
          <main
            className="glass pad"
            style={{ maxWidth: 460, display: 'grid', gap: 16, justifyItems: 'start' }}
          >
            <MyrteFlower size={34} />
            <h1 className="h1">Un imprévu vient de se produire</h1>
            <p className="lead">
              Tu peux recharger la maquette : tes données de test locales sont conservées.
            </p>
            <button type="button" className="btn now" onClick={() => window.location.reload()}>
              Recharger la maquette
            </button>
          </main>
        </div>
      );
    }
    return this.props.children;
  }
}
