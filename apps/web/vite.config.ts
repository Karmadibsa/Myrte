import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const source = (file: string) => fileURLToPath(new URL(`./src/${file}`, import.meta.url));

/* Démo (`--mode demo`) : les mêmes écrans, avec un faux client de données à la place de Supabase.
   Le remplacement (client de données, retour des testeurs) se fait ici, à la construction : l'application publiée ne contient ni les
   données fictives ni le moindre test « suis-je une démo ? ». Voir src/demo/. */
const demoPlugin: Plugin = {
  name: 'myrte-demo',
  enforce: 'pre',
  async resolveId(id, importer, options) {
    const swaps: Array<[string, string, string]> = [
      ['/supabase', 'lib/supabase.ts', 'demo/supabase.ts'],
      ['/test-feedback', 'feedback/test-feedback.tsx', 'feedback/test-feedback.demo.tsx'],
    ];
    const swap = swaps.find(([suffix]) => id.endsWith(suffix));
    if (!swap) return null;
    const found = await this.resolve(id, importer, { ...options, skipSelf: true });
    return found?.id === source(swap[1]) ? source(swap[2]) : found;
  },
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace('/src/main.tsx', '/src/demo/main.tsx'),
  },
};

/* Chemin de service : « / » seul (app autonome), « /app/ » quand l'app est assemblée dans le site
   unique (vitrine /, maquette /demo, app /app). Voir scripts/build-site.mjs. */
export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  const rawBase = demo ? '/demo-app/' : (loadEnv(mode, '.', '').MYRTE_BASE ?? '/');
  const quickFeedback = !demo && loadEnv(mode, '.', 'MYRTE_').MYRTE_QUICK_FEEDBACK === 'true';
  const base = `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
  if (demo)
    return {
      base,
      envDir: '../..',
      /* L'app et sa démo peuvent tourner en même temps (pnpm dev:site) : pas de cache commun. */
      cacheDir: 'node_modules/.vite-demo',
      plugins: [react(), demoPlugin],
    };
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
