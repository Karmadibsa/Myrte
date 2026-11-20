import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // No user text or private payload is logged here. External telemetry is not part of the MVP.
    console.error('MYRTE_UI_ERROR', { name: error.name, componentStack: info.componentStack });
  }

  render() {
    if (this.state.hasError) {
      return (
        <main id="main-content">
          <h1>Un problème est survenu</h1>
          <p>
            Vous pouvez recharger la page. Vos brouillons locaux ne sont pas supprimés par cet
            écran.
          </p>
          <button type="button" onClick={() => window.location.reload()}>
            Recharger
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
