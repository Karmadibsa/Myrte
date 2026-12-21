/* La vraie application (apps/web), construite en mode démo, servie sous « /demo-app/ ».
   La maquette l'affiche dans un cadre : les testeurs voient les vrais écrans, avec des données
   fictives, et les deux ne peuvent plus diverger. Fonctionne en développement, à la construction
   et en aperçu, donc avec tous les lanceurs, sans commande de plus. */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';

const BASE = '/demo-app/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web');
const shared = { root, configFile: path.join(root, 'vite.config.ts'), mode: 'demo' };

export function myrteDemoAppPlugin() {
  let outDir = '';
  return {
    name: 'myrte-demo-app',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir, 'demo-app');
    },
    async configureServer(server) {
      const app = await createServer({
        ...shared,
        appType: 'spa',
        server: {
          middlewareMode: true,
          ...(server.httpServer ? { hmr: { server: server.httpServer } } : {}),
        },
      });
      server.httpServer?.once('close', () => void app.close());
      server.middlewares.use((req, res, next) =>
        req.url?.startsWith(BASE) ? app.middlewares(req, res, next) : next(),
      );
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        if (pathname.startsWith(BASE) && !path.extname(pathname)) req.url = `${BASE}index.html`;
        next();
      });
    },
    async closeBundle() {
      // Les tests chargent aussi cette configuration, sans rien construire.
      if (process.env.VITEST || this.meta.watchMode) return;
      await build({ ...shared, build: { outDir, emptyOutDir: true } });
    },
  };
}
