import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { myrteDemoAppPlugin } from './demo-app-plugin.mjs';
import { myrteLocalFeedbackPlugin } from './local-feedback-plugin.mjs';

/* Site unique en local (scripts/dev-site.mjs) : « /app » est relayé vers l'app (port 5173),
   lancée avec la base « /app/ ». Sans ce réglage, la maquette reste seule, comme avant. */
export default defineConfig(({ mode }) => {
  const unified = loadEnv(mode, '.', '').VITE_UNIFIED_SITE === 'true';
  return {
    plugins: [
      react(),
      myrteLocalFeedbackPlugin(),
      /* Les tests lisent aussi cette configuration : ils n'ont pas besoin de l'application. */
      ...(process.env.VITEST ? [] : [myrteDemoAppPlugin()]),
      ...(unified
        ? [
            {
              name: 'myrte-app-trailing-slash',
              configureServer(server: {
                middlewares: {
                  use: (
                    fn: (
                      req: { url?: string },
                      res: {
                        statusCode: number;
                        setHeader: (k: string, v: string) => void;
                        end: () => void;
                      },
                      next: () => void,
                    ) => void,
                  ) => void;
                };
              }) {
                /* « /app » sans barre finale -> « /app/ » (comme la redirection Netlify). */
                server.middlewares.use((req, res, next) => {
                  const [path = '', query] = (req.url ?? '').split('?');
                  if (path !== '/app') return next();
                  res.statusCode = 301;
                  res.setHeader('Location', `/app/${query ? `?${query}` : ''}`);
                  res.end();
                });
              },
            },
          ]
        : []),
    ],
    ...(unified
      ? {
          server: {
            /* Seulement « /app » et « /app/... » : pas « /apple-touch-icon.png ». */
            proxy: { '^/app/': { target: 'http://localhost:5173', ws: true } },
          },
        }
      : {}),
  };
});
