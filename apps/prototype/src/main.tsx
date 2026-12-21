import '@myrte/ui/myrte.css';
import '@myrte/ui/kit.css';
import './app/app.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MaquetteApp } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { registerServiceWorker } from './app/notifications';
import { installFeedbackDiagnostics } from './feedback/feedback-diagnostics';
import { missionsKey } from './app/flows/Missions';
import { clearDemoData } from './app/demo-frame';
import { resolveEdition } from './app/model';

/* ?fresh=1 : repartir de zéro dans l'édition demandée, comme un nouveau testeur.
   Les résultats des tests déjà passés (archive) sont conservés. */
async function resetIfFresh(): Promise<void> {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('fresh')) return;
  const edition = resolveEdition(url.searchParams, url.pathname, false, null);
  const sfx = edition === 'public' ? '.public' : '';
  try {
    for (const k of [`myrte.maquette.ui.v1${sfx}`, missionsKey(edition)]) {
      window.localStorage.removeItem(k);
    }
  } catch {
    /* stockage indisponible */
  }
  await clearDemoData();
  url.searchParams.delete('fresh');
  window.history.replaceState(null, '', url);
}

await resetIfFresh();
installFeedbackDiagnostics();
registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <MaquetteApp />
    </ErrorBoundary>
  </React.StrictMode>,
);
