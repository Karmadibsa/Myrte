import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { router } from './app/router';
import { AuthProvider } from './auth/AuthProvider';
import { ErrorBoundary } from './app/ErrorBoundary';
import { UndoProvider } from '@myrte/ui';
import '@myrte/ui/tokens.css';
import '@myrte/ui/primitives.css';
import '@myrte/ui/myrte.css';
import '@myrte/ui/kit.css';
import './styles/global.css';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <UndoProvider>
          <RouterProvider router={router} />
        </UndoProvider>
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
