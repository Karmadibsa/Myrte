import '@myrte/ui/myrte.css';
import './app/app.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MaquetteApp } from './app/App';
import { registerServiceWorker } from './app/notifications';
import { installFeedbackDiagnostics } from './feedback/feedback-diagnostics';

installFeedbackDiagnostics();
registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MaquetteApp />
  </React.StrictMode>,
);
