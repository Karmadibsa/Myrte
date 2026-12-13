import { useState, type JSX } from 'react';
import { Button, Card, CheckCircleIcon, DownloadIcon, ShareIcon, StatusBadge } from '@myrte/ui';
import type { GoalRecord, SessionRecord } from '../data/cercle-axel-seed';

export type StoryThemeId = 'velvet_dark' | 'stone_light' | 'myrte_signature';

export interface StoryCardGeneratorProps {
  title: string;
  subtitle: string;
  badgeText: string;
  metricsLine: string;
  highlightNote: string;
  progressPct?: number;
  kickerText?: string;
  onClose?: () => void;
  onShareToCircle?: () => void;
}

interface StoryPalette {
  id: StoryThemeId;
  label: string;
  bg: string;
  glow: string;
  card: string;
  border: string;
  brand: string;
  ink: string;
  muted: string;
  metric: string;
  note: string;
  badgeBg: string;
  badgeInk: string;
}

const STORY_PALETTES: readonly StoryPalette[] = [
  {
    id: 'velvet_dark',
    label: 'Nuit feutrée',
    bg: '#151320',
    glow: 'rgba(139, 118, 226, 0.16)',
    card: '#1f1c2e',
    border: '#3a3454',
    brand: '#8b76e2',
    ink: '#f4f1fa',
    muted: '#bab3ce',
    metric: '#45b98b',
    note: '#e0964a',
    badgeBg: 'rgba(139, 118, 226, 0.18)',
    badgeInk: '#ddd2ff',
  },
  {
    id: 'stone_light',
    label: 'Pierre claire',
    bg: '#f5f2eb',
    glow: 'rgba(75, 43, 184, 0.08)',
    card: '#ffffff',
    border: '#dad4c8',
    brand: '#4b2bb8',
    ink: '#16141f',
    muted: '#5e596e',
    metric: '#0f7a53',
    note: '#b45309',
    badgeBg: 'rgba(75, 43, 184, 0.10)',
    badgeInk: '#4b2bb8',
  },
  {
    id: 'myrte_signature',
    label: 'Signature Myrte',
    bg: '#231747',
    glow: 'rgba(255, 255, 255, 0.10)',
    card: '#2e1f59',
    border: '#6851b6',
    brand: '#b8a5ff',
    ink: '#ffffff',
    muted: '#d8d0ef',
    metric: '#6ee7b7',
    note: '#f6bd78',
    badgeBg: 'rgba(255, 255, 255, 0.14)',
    badgeInk: '#ffffff',
  },
];

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderInstagramStoryCanvas(
  props: StoryCardGeneratorProps,
  themeId: StoryThemeId,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const palette = STORY_PALETTES.find((p) => p.id === themeId) ?? STORY_PALETTES[0]!;

  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top botanical radial light
  const radGrad = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 280, 820);
  radGrad.addColorStop(0, palette.glow);
  radGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, W, H);

  // Top brand header
  ctx.save();
  ctx.fillStyle = palette.brand;
  drawRoundedRect(ctx, 88, 128, 64, 64, 18);
  ctx.fill();

  ctx.strokeStyle = palette.id === 'stone_light' ? '#ffffff' : palette.bg;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(120, 174);
  ctx.lineTo(120, 150);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(111, 154, 10, 6, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = palette.id === 'stone_light' ? '#ffffff' : palette.bg;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(129, 148, 10, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText('Myrte', 174, 162);

  // Kicker / Badge on top right
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const badgeLabel = props.badgeText;
  const badgeW = Math.min(480, ctx.measureText(badgeLabel).width + 52);
  ctx.fillStyle = palette.badgeBg;
  drawRoundedRect(ctx, W - 88 - badgeW, 134, badgeW, 54, 999);
  ctx.fill();
  ctx.fillStyle = palette.badgeInk;
  ctx.textAlign = 'center';
  ctx.fillText(badgeLabel, W - 88 - badgeW / 2, 162);
  ctx.restore();

  // Main central editorial card
  const cardX = 88;
  const cardY = 276;
  const cardW = W - 176;
  const cardH = 1360;

  ctx.save();
  ctx.fillStyle = palette.card;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  let cursorY = cardY + 96;

  if (props.kickerText) {
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.brand;
    ctx.textAlign = 'left';
    ctx.fillText(props.kickerText, cardX + 72, cursorY);
    cursorY += 56;
  }

  // Title
  ctx.font = '800 66px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const titleLines = wrapTextLines(ctx, props.title, cardW - 144, 3);
  for (const line of titleLines) {
    ctx.fillText(line, cardX + 72, cursorY);
    cursorY += 80;
  }

  cursorY += 16;
  ctx.font = '500 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.muted;
  const subLines = wrapTextLines(ctx, props.subtitle, cardW - 144, 3);
  for (const line of subLines) {
    ctx.fillText(line, cardX + 72, cursorY);
    cursorY += 48;
  }

  // Optional Progress Ring for Objectives & Bilan
  if (typeof props.progressPct === 'number' && !Number.isNaN(props.progressPct)) {
    const pct = Math.max(0, Math.min(100, Math.round(props.progressPct)));
    const ringCy = Math.max(cursorY + 210, 950);
    const ringCx = W / 2;
    const radius = 152;

    ctx.beginPath();
    ctx.arc(ringCx, ringCy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 28;
    ctx.stroke();

    if (pct > 0) {
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
      ctx.strokeStyle = pct >= 100 ? palette.metric : palette.brand;
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct} %`, ringCx, ringCy - 6);

    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('avancement atteint', ringCx, ringCy + 58);

    cursorY = ringCy + radius + 90;
  } else {
    cursorY = Math.max(cursorY + 90, 960);
  }

  // Metrics container anchored cleanly inside bottom third of central card
  const boxX = cardX + 64;
  const boxW = cardW - 128;
  const boxY = Math.max(cursorY, cardY + cardH - 380);
  const boxH = 156;

  ctx.fillStyle = palette.bg;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.metric;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const metricLines = wrapTextLines(ctx, props.metricsLine, boxW - 64, 2);
  if (metricLines.length === 1) {
    ctx.fillText(metricLines[0]!, boxX + 32, boxY + boxH / 2);
  } else if (metricLines.length >= 2) {
    ctx.fillText(metricLines[0]!, boxX + 32, boxY + boxH / 2 - 24);
    ctx.fillText(metricLines[1]!, boxX + 32, boxY + boxH / 2 + 26);
  }

  // Highlight note beneath metrics
  ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.note;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const noteLines = wrapTextLines(ctx, props.highlightNote, boxW, 2);
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, boxX, boxY + boxH + 44 + idx * 42);
  });
  ctx.restore();

  // Footer signature
  ctx.save();
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = palette.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Myrte · Bouger à son rythme sans culpabilité', W / 2, 1760);
  ctx.restore();

  return canvas;
}

export function buildSessionStorySummary(session: SessionRecord): StoryCardGeneratorProps {
  const statusBadge =
    session.status === 'completed_adapted'
      ? session.usedPlanB
        ? 'Sauvée via Plan B'
        : 'Séance adaptée'
      : session.status === 'completed_plus'
        ? 'Séance Fait +'
        : 'Séance validée';

  const kmPart = session.actualKm > 0 ? `${session.actualKm} km · ` : '';
  const elevPart = session.actualElevationM > 0 ? `${session.actualElevationM} m D+ · ` : '';
  const feelPart =
    session.feelingScale !== undefined
      ? `Ressenti ${session.feelingScale > 0 ? `+${session.feelingScale}` : session.feelingScale} / +5 (échelle -5 à +5)`
      : 'Régularité tenue sans pression';

  return {
    title: session.title,
    subtitle: `${session.sportLabel} · ${session.dayLabel}`,
    badgeText: statusBadge,
    kickerText: 'Sortie du jour',
    metricsLine: `${kmPart}${session.actualMinutes || session.plannedMinutes} min${elevPart ? ` · ${elevPart}` : ''}`,
    highlightNote: feelPart,
  };
}

export function buildGoalStorySummary(goal: GoalRecord): StoryCardGeneratorProps {
  const pct = Math.min(100, Math.round((goal.currentValue / Math.max(1, goal.targetValue)) * 100));
  const unitSuffix = goal.unit.trim().startsWith('/') ? '' : ` ${goal.unit}`;
  const kindLabel =
    goal.category === 'regularity'
      ? 'Cap régularité'
      : goal.category === 'sport_cap'
        ? 'Objectif sportif'
        : 'Repère bien-être';

  return {
    title: goal.title,
    subtitle: `Horizon : ${goal.deadlineLabel}`,
    badgeText: kindLabel,
    kickerText: 'Progression personnelle',
    progressPct: pct,
    metricsLine: `${goal.currentValue} / ${goal.targetValue}${unitSuffix}`,
    highlightNote:
      pct >= 100
        ? 'Cap atteint sans pression de série ni classement.'
        : 'Pas à pas à mon rythme vers cet objectif.',
  };
}

export function StoryCardGenerator(props: StoryCardGeneratorProps): JSX.Element {
  const [sharedToCircle, setSharedToCircle] = useState(false);
  const [themeId, setThemeId] = useState<StoryThemeId>('velvet_dark');
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const activePalette = STORY_PALETTES.find((p) => p.id === themeId) ?? STORY_PALETTES[0]!;

  const handleDownloadPng = (): void => {
    const canvas = renderInstagramStoryCanvas(props, themeId);
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const anchor = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const slug = (props.kickerText ?? 'carte')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24);
    anchor.href = dataUrl;
    anchor.download = `myrte-story-${slug || 'carte'}-${dateStamp}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setDownloadNote('Story PNG 1080×1920 téléchargée');
  };

  return (
    <Card
      padding="md"
      variant="highlight"
      data-myrte-screen="Carte Story Instagram 9:16"
      data-myrte-type="card"
      data-myrte-label="Générateur Story Instagram 9:16"
    >
      <div className="proto-inline-between">
        <div className="proto-inline-label">
          <StatusBadge tone="brand">{props.badgeText}</StatusBadge>
          <span className="proto-history-meta">Format Instagram 1080×1920 (9:16)</span>
        </div>
        {props.onClose ? (
          <Button variant="ghost" size="sm" onClick={props.onClose}>
            Fermer
          </Button>
        ) : null}
      </div>

      <div className="proto-chip-row proto-mt-2" role="group" aria-label="Style de la Story">
        {STORY_PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`proto-chip ${themeId === p.id ? 'proto-chip--active' : ''}`.trim()}
            aria-pressed={themeId === p.id}
            onClick={() => setThemeId(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="proto-story-stage proto-mt-3">
        <div
          className="proto-story-916"
          style={{
            background: activePalette.bg,
            color: activePalette.ink,
            borderColor: activePalette.border,
          }}
        >
          <div className="proto-story-916__top">
            <span className="proto-story-916__brand" style={{ color: activePalette.ink }}>
              Myrte
            </span>
            <span
              className="proto-story-916__pill"
              style={{ background: activePalette.badgeBg, color: activePalette.badgeInk }}
            >
              {props.badgeText}
            </span>
          </div>

          <div
            className="proto-story-916__card"
            style={{ background: activePalette.card, borderColor: activePalette.border }}
          >
            {props.kickerText ? (
              <div className="proto-story-916__kicker" style={{ color: activePalette.brand }}>
                {props.kickerText}
              </div>
            ) : null}
            <div className="proto-story-916__title">{props.title}</div>
            <div className="proto-story-916__sub" style={{ color: activePalette.muted }}>
              {props.subtitle}
            </div>

            {typeof props.progressPct === 'number' ? (
              <div className="proto-story-916__ring-wrap">
                <svg width="74" height="74" viewBox="0 0 74 74" className="proto-goal-ring__svg">
                  <circle
                    cx="37"
                    cy="37"
                    r="30"
                    fill="none"
                    stroke={activePalette.border}
                    strokeWidth="6"
                  />
                  <circle
                    cx="37"
                    cy="37"
                    r="30"
                    fill="none"
                    stroke={props.progressPct >= 100 ? activePalette.metric : activePalette.brand}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={188.5}
                    strokeDashoffset={
                      188.5 * (1 - Math.max(0, Math.min(100, props.progressPct)) / 100)
                    }
                  />
                </svg>
                <span className="proto-story-916__ring-val myrte-tabular">
                  {Math.round(props.progressPct)} %
                </span>
              </div>
            ) : null}

            <div
              className="proto-story-916__metrics myrte-tabular"
              style={{
                background: activePalette.bg,
                borderColor: activePalette.border,
                color: activePalette.metric,
              }}
            >
              {props.metricsLine}
            </div>
            <div className="proto-story-916__note" style={{ color: activePalette.note }}>
              {props.highlightNote}
            </div>
          </div>

          <div className="proto-story-916__foot" style={{ color: activePalette.muted }}>
            Myrte · Bouger à son rythme
          </div>
        </div>
      </div>

      <div className="proto-actions-row proto-mt-3">
        <Button
          variant="primary"
          size="sm"
          icon={<DownloadIcon size={15} />}
          onClick={handleDownloadPng}
        >
          Télécharger Story Insta (.png)
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={sharedToCircle}
          icon={sharedToCircle ? <CheckCircleIcon size={15} /> : <ShareIcon size={15} />}
          onClick={() => {
            if (sharedToCircle) return;
            props.onShareToCircle?.();
            setSharedToCircle(true);
          }}
        >
          {sharedToCircle ? 'Publiée dans le Cercle' : 'Partager dans mon Cercle'}
        </Button>
        {downloadNote ? <span className="proto-history-meta">{downloadNote}</span> : null}
      </div>
    </Card>
  );
}
