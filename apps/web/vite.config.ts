import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/* Chemin de service : « / » seul (app autonome), « /app/ » quand l'app est assemblée dans le site
   unique (vitrine /, maquette /demo, app /app). Voir scripts/build-site.mjs. */
export default defineConfig(({ mode }) => {
  const rawBase = loadEnv(mode, '.', '').MYRTE_BASE ?? '/';
  const quickFeedback = loadEnv(mode, '.', 'MYRTE_').MYRTE_QUICK_FEEDBACK === 'true';
  const base = `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
  return {
    base,
    envDir: '../..',
    resolve: {
      alias: {
        // Aucun usage du temps réel : voir src/lib/no-realtime.ts.
        '@supabase/realtime-js': fileURLToPath(
          new URL('./src/lib/no-realtime.ts', import.meta.url),
        ),
      },
    },
    plugins: [
      react(),
      /* Site unique en local : le bouton « Un retour » (servi par la maquette, port 5175) y est aussi. */
      {
        name: 'myrte-quick-feedback',
        transformIndexHtml: {
          order: 'post' as const,
          handler(html: string, ctx: { server?: unknown }) {
            if (!ctx.server || !quickFeedback) return html;
            return html.replace(
              '</body>',
              '<script src="/quick-feedback.js" defer></script></body>',
            );
          },
        },
      },
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Myrte',
          short_name: 'Myrte',
          lang: 'fr',
          display: 'standalone',
          start_url: base,
          scope: base,
          background_color: '#f5f3fa',
          theme_color: '#5a3ce0',
          icons: [
            { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: `${base}icon-maskable-512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
  };
});
