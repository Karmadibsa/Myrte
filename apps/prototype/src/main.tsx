import './styles/fonts.css';
import '@myrte/ui/tokens.css';
import '@myrte/ui/primitives.css';
import './styles/prototype.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
