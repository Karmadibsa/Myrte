import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { AuthProvider } from './auth/AuthProvider';
import { ErrorBoundary } from './app/ErrorBoundary';
import { keepNavTapsDuringTransitions } from './app/nav-tap';
import '@myrte/ui/tokens.css';
import '@myrte/ui/primitives.css';
import '@myrte/ui/myrte.css';
import '@myrte/ui/kit.css';
import './styles/global.css';
import './styles/shell.css';
import './styles/polish.css';
import './styles/screens.css';
import './styles/account.css';

keepNavTapsDuringTransitions();
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
