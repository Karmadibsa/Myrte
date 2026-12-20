import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { myrteLocalFeedbackPlugin } from './local-feedback-plugin.mjs';

/* Site unique en local (scripts/dev-site.mjs) : « /app » est relayé vers l'app (port 5173),
   lancée avec la base « /app/ ». Sans ce réglage, la maquette reste seule, comme avant. */
export default defineConfig(({ mode }) => {
  const unified = loadEnv(mode, '.', '').VITE_UNIFIED_SITE === 'true';
  return {
    plugins: [react(), myrteLocalFeedbackPlugin()],
    ...(unified
      ? { server: { proxy: { '/app': { target: 'http://localhost:5173', ws: true } } } }
      : {}),
  };
});
