/* Dessin des cartes à partager sur un <canvas> (aucune dépendance, polices de l'appli). */
import {
  FORMAT_SIZE,
  type ShareCardModel,
  type ShareDot,
  type ShareFormat,
  type ShareTheme,
  type ShareTone,
} from './share-card';

interface Palette {
  bg0: string;
  bg1: string;
  ink: string;
  soft: string;
  panel: string;
  berryA: string;
  berryB: string;
  leaf: string;
}

const PALETTE: Record<ShareTheme, Palette> = {
  violet: {
    bg0: '#4727a8',
    bg1: '#2a1470',
    ink: '#ffffff',
    soft: '#d5cbfd',
    panel: 'rgba(255,255,255,0.12)',
    berryA: '#ffffff',
    berryB: '#d5cbfd',
    leaf: '#7ae0ae',
  },
  light: {
    bg0: '#f5f3fa',
    bg1: '#e6e0f7',
    ink: '#1b1530',
    soft: '#5b5475',
    panel: 'rgba(90,60,224,0.08)',
    berryA: '#5a3ce0',
    berryB: '#7d62ff',
    leaf: '#1f7a52',
  },
};

const TONE_COLOR: Record<ShareTheme, Record<ShareTone, string>> = {
  violet: {
    done: '#7ae0ae',
    planb: '#ffffff',
    adapted: '#ffc66b',
    rest: '#b7c0d4',
    cancelled: '#ff9a8a',
  },
  light: {
    done: '#1f7a52',
    planb: '#5a3ce0',
    adapted: '#a86400',
    rest: '#5b6478',
    cancelled: '#c23a2a',
  },
};

const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const BODY = 'Hanken, system-ui, sans-serif';

/** Marque : le duo de baies et la feuille (3 formes, lisible en petit). */
function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, p: Palette) {
  const k = size / 32;
  ctx.fillStyle = p.berryA;
  ctx.beginPath();
  ctx.arc(x + 12 * k, y + 20 * k, 8 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.berryB;
  ctx.beginPath();
  ctx.arc(x + 24 * k, y + 12 * k, 4.5 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.leaf;
  ctx.beginPath();
  ctx.ellipse(x + 22 * k, y + 4 * k, 5 * k, 2.6 * k, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Forme propre à chaque état, pour ne jamais compter sur la couleur seule. */
function drawDot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tone: ShareTone,
  color: string,
  bg: string,
) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.28;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (tone === 'done') ctx.fill();
  else ctx.stroke();
  ctx.strokeStyle = tone === 'done' ? bg : color;
  ctx.beginPath();
  if (tone === 'done') {
    ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.36);
    ctx.lineTo(cx + r * 0.46, cy - r * 0.34);
  } else if (tone === 'planb') {
    ctx.fillStyle = color;
    ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (tone === 'adapted') {
    ctx.moveTo(cx - r * 0.45, cy);
    ctx.lineTo(cx + r * 0.45, cy);
  } else if (tone === 'rest') {
    ctx.arc(cx + r * 0.1, cy, r * 0.42, 0.8, Math.PI * 2 - 0.8);
  } else {
    ctx.moveTo(cx - r * 0.34, cy - r * 0.34);
    ctx.lineTo(cx + r * 0.34, cy + r * 0.34);
    ctx.moveTo(cx + r * 0.34, cy - r * 0.34);
    ctx.lineTo(cx - r * 0.34, cy + r * 0.34);
  }
  if (tone !== 'planb') ctx.stroke();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export interface RenderOptions {
  format: ShareFormat;
  theme: ShareTheme;
  /** Prénom affiché en pied de carte (vide : aucun). */
  name?: string;
}

export function renderShareCard(
  canvas: HTMLCanvasElement,
  m: ShareCardModel,
  { format, theme, name }: RenderOptions,
): void {
  const { w, h } = FORMAT_SIZE[format];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const p = PALETTE[theme];
  const tones = TONE_COLOR[theme];
  const pad = 88;
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, p.bg0);
  g.addColorStop(1, p.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';

  /* En-tête : marque et mot-symbole. */
  drawMark(ctx, pad, pad, 72, p);
  ctx.fillStyle = p.ink;
  ctx.font = `800 56px ${DISPLAY}`;
  ctx.fillText('MYRTE', pad + 92, pad + 56);

  const tall = format === 'story';
  let y = tall ? 420 : 300;

  ctx.fillStyle = tones[m.tone];
  ctx.font = `700 40px ${DISPLAY}`;
  ctx.letterSpacing = '4px';
  ctx.fillText(m.kicker, pad, y);
  ctx.letterSpacing = '0px';
  y += tall ? 40 : 28;

  ctx.fillStyle = p.ink;
  ctx.font = `800 ${tall ? 132 : 104}px ${DISPLAY}`;
  const titleLines = wrap(ctx, m.title.toUpperCase(), w - pad * 2).slice(0, 3);
  const lh = tall ? 130 : 102;
  y += lh * 0.85;
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += lh;
  }
  y -= lh * 0.35;
  if (m.subtitle) {
    ctx.fillStyle = p.soft;
    ctx.font = `500 ${tall ? 44 : 38}px ${BODY}`;
    ctx.fillText(m.subtitle, pad, y);
    y += tall ? 90 : 64;
  }

  /* Chiffres clés : la taille s'ajuste pour que les valeurs ne se touchent jamais. */
  const avail = w - pad * 2;
  const gap = 56;
  let big = tall ? 150 : 112;
  const widthOf = (size: number): number => {
    ctx.font = `800 ${size}px ${DISPLAY}`;
    const labelFont = `500 ${tall ? 36 : 32}px ${BODY}`;
    let total = gap * (m.stats.length - 1);
    for (const s of m.stats) {
      const vw = ctx.measureText(s.value).width;
      ctx.font = labelFont;
      total += Math.max(vw, ctx.measureText(s.label).width);
      ctx.font = `800 ${size}px ${DISPLAY}`;
    }
    return total;
  };
  while (big > 64 && widthOf(big) > avail) big -= 4;
  let x = pad;
  for (const s of m.stats) {
    ctx.fillStyle = p.ink;
    ctx.font = `800 ${big}px ${DISPLAY}`;
    const vw = ctx.measureText(s.value).width;
    ctx.fillText(s.value, x, y + big * 0.8);
    ctx.fillStyle = p.soft;
    ctx.font = `500 ${tall ? 36 : 32}px ${BODY}`;
    ctx.fillText(s.label, x, y + big * 0.8 + 52);
    x += Math.max(vw, ctx.measureText(s.label).width) + gap;
  }
  y += big + 120;

  /* Rang des séances (semaine, mois). */
  if (m.dots.length) {
    const dots: ShareDot[] = m.dots.slice(0, 28);
    const r = dots.length > 14 ? 26 : 34;
    const step = Math.min(r * 2.7, (w - pad * 2 - r * 2) / Math.max(1, dots.length - 1));
    dots.forEach((d, i) => drawDot(ctx, pad + r + i * step, y, r, d.tone, tones[d.tone], p.bg1));
    y += r + 56;
    ctx.fillStyle = p.soft;
    ctx.font = `500 ${tall ? 36 : 32}px ${BODY}`;
    for (const line of wrap(ctx, m.legend.join(' · '), w - pad * 2)) {
      ctx.fillText(line, pad, y);
      y += 46;
    }
    y += 24;
  }

  if (m.savedLine) {
    const bh = 120;
    ctx.fillStyle = p.panel;
    ctx.beginPath();
    ctx.roundRect(pad, y, w - pad * 2, bh, 32);
    ctx.fill();
    drawDot(ctx, pad + 64, y + bh / 2, 28, 'planb', tones.planb, p.bg1);
    ctx.fillStyle = p.ink;
    ctx.font = `600 ${tall ? 38 : 34}px ${BODY}`;
    const lines = wrap(ctx, m.savedLine, w - pad * 2 - 150);
    lines
      .slice(0, 2)
      .forEach((l, i) => ctx.fillText(l, pad + 120, y + 56 + i * 44 - (lines.length > 1 ? 14 : 0)));
  }

  /* Pied : slogan et prénom facultatif. */
  ctx.fillStyle = p.soft;
  ctx.font = `500 ${tall ? 38 : 32}px ${BODY}`;
  ctx.fillText('Bouger, même quand la semaine déraille', pad, h - pad - (name ? 56 : 0));
  if (name) {
    ctx.fillStyle = p.ink;
    ctx.font = `700 ${tall ? 44 : 38}px ${BODY}`;
    ctx.fillText(name, pad, h - pad);
  }
}

/** PNG de la carte ; rejette si le navigateur ne sait pas l'encoder. */
export function cardToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png');
  });
}
