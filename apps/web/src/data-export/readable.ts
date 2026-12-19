/** Export lisible : même contenu que le JSON du compte, présenté en page HTML sans script. */

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const label = (key: string) => esc(key.replace(/_/g, ' '));

function renderValue(value: unknown, depth: number): string {
  if (value === null || value === undefined) return '<em>non renseigné</em>';
  if (typeof value === 'boolean') return value ? 'oui' : 'non';
  if (typeof value === 'number') return esc(String(value));
  if (typeof value === 'string') return esc(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return '<em>aucun</em>';
    return `<ol>${value.map((item) => `<li>${renderValue(item, depth + 1)}</li>`).join('')}</ol>`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return '<em>vide</em>';
    return `<dl>${entries
      .map(([k, v]) => `<dt>${label(k)}</dt><dd>${renderValue(v, depth + 1)}</dd>`)
      .join('')}</dl>`;
  }
  return esc(String(value));
}

export function buildReadableExport(data: Record<string, unknown>): string {
  const generated = typeof data.generated_at === 'string' ? data.generated_at : '';
  const sections = Object.entries(data)
    .filter(([key]) => key !== 'generated_at' && key !== 'export_version')
    .map(([key, value]) => `<section><h2>${label(key)}</h2>${renderValue(value, 0)}</section>`)
    .join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mes données Myrte</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#1c1b22}h1{font-size:26px}h2{font-size:20px;text-transform:capitalize;border-top:1px solid #ddd;padding-top:16px}dl{margin:0;display:grid;grid-template-columns:minmax(120px,220px) 1fr;gap:4px 16px}dt{color:#555;text-transform:capitalize}dd{margin:0;overflow-wrap:anywhere}ol{margin:0;padding-left:20px}</style></head><body><h1>Mes données Myrte</h1><p>Document généré le ${esc(generated)}. Il contient les mêmes informations que l’export JSON, présentées pour être lues.</p>${sections}</body></html>`;
}
