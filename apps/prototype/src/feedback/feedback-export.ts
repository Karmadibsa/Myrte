import type { SubmittedFeedbackRecord } from './feedback-types';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function escapeMarkdownHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function formatFeedbackMarkdown(
  record: SubmittedFeedbackRecord,
  options?: { screenshotPath?: string },
): string {
  const kindTag = record.feedback_type === 'bug' ? 'BUG' : 'IDEE';
  const title = escapeMarkdownHtml(record.title || 'Sans titre');
  const desc = escapeMarkdownHtml(record.description || '—');
  const details = record.details ? escapeMarkdownHtml(record.details) : '';
  const created = record.createdAt.replace('T', ' ').slice(0, 19);

  const lines: string[] = [
    `### [${kindTag}] ${title}`,
    `- **ID :** \`${record.id}\` | **Date :** ${created} | **Auteur :** ${escapeMarkdownHtml(record.tester_name || 'Anonyme')} | **Mode :** ${record.deliveryStatus}`,
    `- **Écran & cible :** ${escapeMarkdownHtml(record.target_breadcrumb)}`,
    `- **Description :** ${desc}`,
  ];

  if (record.feedback_type === 'bug') {
    lines.push(`- **Gravité :** ${escapeMarkdownHtml(record.severity || 'Gênant')}`);
  }
  if (details) {
    lines.push(`- **Précisions :** ${details}`);
  }
  if (record.target_rect || record.click_point || record.target_selector) {
    const techParts = [
      record.target_selector ? `\`${record.target_selector}\`` : '',
      record.target_rect ?? '',
      record.click_point ? `clic ${record.click_point}` : '',
    ].filter(Boolean);
    lines.push(`- **Repères techniques :** ${techParts.join(' · ')}`);
  }
  lines.push(
    `- **Contexte UI :** ${record.viewport_mode} · thème \`${record.theme}\` · persona \`${record.persona}\` · \`${record.app_version}\``,
  );

  if (options?.screenshotPath) {
    lines.push(`- **Capture :** ![${title}](${options.screenshotPath})`);
  }

  if (record.diagnostics) {
    if (record.diagnostics.errors.length > 0) {
      lines.push(
        `- **Erreurs JS récentes :** ${record.diagnostics.errors.map(escapeMarkdownHtml).join(' | ')}`,
      );
    }
    if (record.diagnostics.networkFailures.length > 0) {
      lines.push(
        `- **Requêtes HTTP en échec :** ${record.diagnostics.networkFailures.map(escapeMarkdownHtml).join(' | ')}`,
      );
    }
    if (record.diagnostics.userBreadcrumbs.length > 0) {
      lines.push(
        `- **Dernières actions :** ${record.diagnostics.userBreadcrumbs.map(escapeMarkdownHtml).join(' → ')}`,
      );
    }
  }

  return lines.join('\n');
}

function decodeBase64DataUrl(dataUrl: string): { bytes: Uint8Array; ext: string } | null {
  const match = /^data:image\/(png|webp|jpeg);base64,(.+)$/i.exec(dataUrl);
  if (!match) return null;
  try {
    const ext = match[1]!.toLowerCase() === 'webp' ? 'webp' : 'png';
    const binary = atob(match[2]!);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { bytes, ext };
  } catch {
    return null;
  }
}

export function formatAllFeedbacksMarkdown(
  records: readonly SubmittedFeedbackRecord[],
  imageMap?: Map<string, string>,
): string {
  const header = [
    '# Retours maquette Myrte — « Bug ou idée ? »',
    '',
    `- **Total :** ${records.length} retour(s)`,
    `- **Exporté le :** ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    '',
    '---',
    '',
  ].join('\n');

  const body = records
    .map((rec) => {
      const shotPath = imageMap?.get(rec.id);
      return formatFeedbackMarkdown(rec, shotPath ? { screenshotPath: shotPath } : undefined);
    })
    .join('\n\n---\n\n');

  return `${header}${body}\n`;
}

export interface ZipEntryInput {
  name: string;
  data: Uint8Array;
}

/**
 * Construit une archive ZIP standard (méthode STORE, UTF-8) sans dépendance externe.
 */
export function buildZipArchiveBytes(entries: readonly ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localChunks.push(localHeader, data);
    centralChunks.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of localChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(eocd, pos);
  return out;
}

export function buildFeedbackZipBlob(records: readonly SubmittedFeedbackRecord[]): Blob {
  const encoder = new TextEncoder();
  const entries: ZipEntryInput[] = [];
  const imageMap = new Map<string, string>();

  records.forEach((rec, idx) => {
    if (!rec.screenshot_data_url) return;
    const decoded = decodeBase64DataUrl(rec.screenshot_data_url);
    if (!decoded) return;
    const prefix = String(idx + 1).padStart(2, '0');
    const safeId = rec.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const imgPath = `images/${prefix}-${safeId}.${decoded.ext}`;
    imageMap.set(rec.id, imgPath);
    entries.push({ name: imgPath, data: decoded.bytes });
  });

  const md = formatAllFeedbacksMarkdown(records, imageMap);
  const json = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: records.length,
      items: records.map(({ screenshot_data_url: _omit, ...rest }) => {
        void _omit;
        return rest;
      }),
    },
    null,
    2,
  );

  entries.unshift(
    { name: 'retours.md', data: encoder.encode(md) },
    { name: 'retours.json', data: encoder.encode(json) },
  );

  const zipBytes = buildZipArchiveBytes(entries);
  const copy = new Uint8Array(zipBytes.length);
  copy.set(zipBytes);
  return new Blob([copy.buffer], { type: 'application/zip' });
}
