import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const FEEDBACK_DIR = path.join(REPO_ROOT, '.local-feedback');
const IMAGES_DIR = path.join(FEEDBACK_DIR, 'images');

function safeId(raw) {
  const cleaned = String(raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || `fb-${Date.now().toString(36)}`;
}

function buildMarkdownSummary(items) {
  const blocks = [
    '# Retours maquette Myrte (enregistrés en local)',
    '',
    `> Dossier ignoré par Git · Mis à jour le ${new Date().toISOString().slice(0, 19).replace('T', ' ')} · Total : ${items.length}`,
    '',
    '---',
    '',
  ];
  for (const item of items) {
    if (item.kind === 'survey') {
      blocks.push(
        [
          `### [AVIS 3 MIN] ${String(item.tester_name || 'Anonyme')} (\`${String(item.id || '')}\`)`,
          `- **Date :** ${String(item.createdAt || '').slice(0, 19)} | **Support :** ${String(item.device_used || '')} | **Cercle :** ${String(item.tester_circle || '')}`,
          `- **Clarté :** ${String(item.clarity_score || '?')}/5 | **Plan B :** ${String(item.plan_b_score || '?')}/5 | **Sankey :** ${String(item.sankey_readability || '')}`,
          `- **À garder P0 :** ${String(item.must_keep_p0 || '—')}`,
          `- **À simplifier :** ${String(item.to_simplify_p1 || '—')}`,
          `- **Commentaire libre :** ${String(item.free_comment || '—')}`,
        ].join('\n'),
      );
    } else if (item.kind === 'quick') {
      const el = item.element;
      const lines = [
        `### [RETOUR] ${String(item.title || 'Sans titre')} (\`${String(item.id || '')}\`)`,
        `- **Date :** ${String(item.createdAt || '').slice(0, 19)} | **Vue :** ${String(item.page_zone || '')} | **Écran :** ${String(item.viewport || '')} ${String(item.theme || '')}`,
        `- **Page :** \`${String(item.page_url || '')}\` (${String(item.page_screen || '')})`,
        `- **Élément :** ${el ? `${String(el.zone || '')} → ${String(el.element_label || el.element_kind || '')} — \`${String(el.selector || '')}\`` : 'aucun (page entière)'}`,
        `- **Message :** ${String(item.message || '—')}`,
      ];
      if (item.screenshot_file)
        lines.push(`- **Capture locale :** \`${String(item.screenshot_file)}\``);
      blocks.push(lines.join('\n'));
    } else {
      const tag = item.feedback_type === 'bug' ? 'BUG' : 'IDEE';
      const lines = [
        `### [${tag}] ${String(item.title || 'Sans titre')} (\`${String(item.id || '')}\`)`,
        `- **Date :** ${String(item.createdAt || '').slice(0, 19)} | **Auteur :** ${String(item.tester_name || 'Anonyme')} | **Gravité :** ${String(item.severity || '—')}`,
        `- **Écran & cible :** ${String(item.target_breadcrumb || item.target_screen || '')}`,
        `- **Description :** ${String(item.description || '—')}`,
      ];
      if (item.details) lines.push(`- **Précisions :** ${String(item.details)}`);
      if (item.screenshot_file)
        lines.push(`- **Capture locale :** \`${String(item.screenshot_file)}\``);
      const diag = item.diagnostics ?? {};
      if (Array.isArray(diag.errors) && diag.errors.length > 0) {
        lines.push(`- **Erreurs JS :** ${diag.errors.join(' | ')}`);
      }
      if (Array.isArray(diag.networkFailures) && diag.networkFailures.length > 0) {
        lines.push(`- **Erreurs HTTP :** ${diag.networkFailures.join(' | ')}`);
      }
      blocks.push(lines.join('\n'));
    }
    blocks.push('\n---\n');
  }
  return blocks.join('\n');
}

export function myrteLocalFeedbackPlugin() {
  return {
    name: 'myrte-local-feedback',
    /* Bouton « Un retour » flottant (serveur de développement seulement, jamais en production). */
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.server) return html;
        return html.replace('</body>', '<script src="/quick-feedback.js" defer></script></body>');
      },
    },
    configureServer(server) {
      /* Sessions de test (missions) : un fichier JSON par session, réécrit à chaque envoi. */
      const TESTS_DIR = path.join(FEEDBACK_DIR, 'tests');
      server.middlewares.use('/__local-missions', (req, res) => {
        if (req.method === 'GET') {
          const list = [];
          if (fs.existsSync(TESTS_DIR)) {
            for (const f of fs.readdirSync(TESTS_DIR)) {
              if (!f.endsWith('.json')) continue;
              try {
                list.push(JSON.parse(fs.readFileSync(path.join(TESTS_DIR, f), 'utf-8')));
              } catch {
                /* fichier illisible ignoré */
              }
            }
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(list));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
          total += chunk.length;
          if (total <= 2 * 1024 * 1024) chunks.push(chunk);
        });
        req.on('end', () => {
          try {
            if (total > 2 * 1024 * 1024) throw new Error('too large');
            const session = JSON.parse(Buffer.concat(chunks).toString('utf-8'))?.session;
            if (!session || typeof session.id !== 'string' || !Array.isArray(session.log)) {
              throw new Error('invalid');
            }
            const id = safeId(session.id);
            fs.mkdirSync(TESTS_DIR, { recursive: true });
            fs.writeFileSync(
              path.join(TESTS_DIR, `${id}.json`),
              JSON.stringify({ ...session, id }, null, 2),
              'utf-8',
            );
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, file: `.local-feedback/tests/${id}.json` }));
          } catch {
            res.statusCode = 400;
            res.end('Invalid payload');
          }
        });
      });

      server.middlewares.use('/__local-feedback', (req, res) => {
        const jsonPath = path.join(FEEDBACK_DIR, 'retours.json');
        if (req.method === 'GET' && String(req.url).includes('format=md')) {
          const mdPath = path.join(FEEDBACK_DIR, 'retours.md');
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
          res.end(fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf-8') : '# Aucun retour\n');
          return;
        }
        if (req.method === 'GET') {
          let list = [];
          if (fs.existsSync(jsonPath)) {
            try {
              const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
              if (Array.isArray(parsed)) list = parsed;
            } catch {
              list = [];
            }
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(list));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
          total += chunk.length;
          if (total <= 8 * 1024 * 1024) chunks.push(chunk);
        });
        req.on('end', () => {
          if (total > 8 * 1024 * 1024) {
            res.statusCode = 413;
            res.end('Payload Too Large');
            return;
          }
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
            const record = payload?.record ?? {};
            const id = safeId(record.id);
            fs.mkdirSync(IMAGES_DIR, { recursive: true });

            let screenshotFile = '';
            const rawShot = record.screenshot_data_url;
            if (typeof rawShot === 'string') {
              const match = /^data:image\/(png|webp|jpeg);base64,(.+)$/i.exec(rawShot);
              if (match) {
                const ext = match[1].toLowerCase() === 'webp' ? 'webp' : 'png';
                const imgName = `${id}.${ext}`;
                fs.writeFileSync(path.join(IMAGES_DIR, imgName), Buffer.from(match[2], 'base64'));
                screenshotFile = `images/${imgName}`;
              }
            }

            const { screenshot_data_url: _omit, ...rest } = record;
            void _omit;
            const cleanRecord = {
              ...rest,
              id,
              kind: payload?.kind || 'feedback',
              ...(screenshotFile ? { screenshot_file: screenshotFile } : {}),
            };

            let existing = [];
            if (fs.existsSync(jsonPath)) {
              try {
                const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
                if (Array.isArray(parsed)) existing = parsed;
              } catch {
                existing = [];
              }
            }

            const updated = [cleanRecord, ...existing.filter((item) => item.id !== id)];
            fs.writeFileSync(jsonPath, JSON.stringify(updated, null, 2), 'utf-8');
            fs.writeFileSync(
              path.join(FEEDBACK_DIR, 'retours.md'),
              buildMarkdownSummary(updated),
              'utf-8',
            );

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, file: '.local-feedback/retours.md' }));
          } catch {
            res.statusCode = 400;
            res.end('Invalid payload');
          }
        });
      });

      const WAITLIST_JSON = path.join(FEEDBACK_DIR, 'waitlist.json');
      server.middlewares.use('/__local-waitlist', (req, res) => {
        if (req.method === 'GET') {
          let list = [];
          if (fs.existsSync(WAITLIST_JSON)) {
            try {
              const parsed = JSON.parse(fs.readFileSync(WAITLIST_JSON, 'utf-8'));
              if (Array.isArray(parsed)) list = parsed;
            } catch {
              list = [];
            }
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(list));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
          total += chunk.length;
          if (total <= 64 * 1024) chunks.push(chunk);
        });
        req.on('end', () => {
          try {
            if (total > 64 * 1024) throw new Error('too large');
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
            const email =
              typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
            const consent = payload?.consent === true || payload?.consent === 'oui';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !consent) {
              throw new Error('invalid');
            }
            fs.mkdirSync(FEEDBACK_DIR, { recursive: true });
            let existing = [];
            if (fs.existsSync(WAITLIST_JSON)) {
              try {
                const parsed = JSON.parse(fs.readFileSync(WAITLIST_JSON, 'utf-8'));
                if (Array.isArray(parsed)) existing = parsed;
              } catch {
                existing = [];
              }
            }
            const entry = {
              id: `wl-${Date.now().toString(36)}`,
              email,
              consent: true,
              createdAt: new Date().toISOString(),
              source: 'vitrine',
            };
            const updated = [entry, ...existing.filter((item) => item.email !== email)];
            fs.writeFileSync(WAITLIST_JSON, JSON.stringify(updated, null, 2), 'utf-8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, file: '.local-feedback/waitlist.json' }));
          } catch {
            res.statusCode = 400;
            res.end('Invalid payload');
          }
        });
      });
    },
  };
}
