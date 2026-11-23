import { useState, type JSX } from 'react';
import { Button, Card, CheckCircleIcon, DownloadIcon, ShareIcon, StatusBadge } from '@myrte/ui';
import type { SessionRecord } from '../data/cercle-axel-seed';

export interface StoryCardGeneratorProps {
  title: string;
  subtitle: string;
  badgeText: string;
  metricsLine: string;
  highlightNote: string;
  onClose?: () => void;
  onShareToCircle?: () => void;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildStorySvgContent(props: StoryCardGeneratorProps): string {
  const safeTitle = escapeXml(props.title);
  const safeSubtitle = escapeXml(props.subtitle);
  const safeBadge = escapeXml(props.badgeText);
  const safeMetrics = escapeXml(props.metricsLine);
  const safeNote = escapeXml(props.highlightNote);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="720" height="420" viewBox="0 0 720 420">
  <rect width="720" height="420" rx="24" fill="#0c100f"/>
  <rect x="24" y="24" width="672" height="372" rx="18" fill="#131917" stroke="#4cc396" stroke-width="1.5"/>
  <rect x="52" y="54" width="220" height="32" rx="8" fill="#14533e"/>
  <text x="162" y="75" text-anchor="middle" fill="#eef2ef" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="600">${safeBadge}</text>
  <text x="52" y="142" fill="#eef2ef" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700">${safeTitle}</text>
  <text x="52" y="182" fill="#b4c2bb" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="17">${safeSubtitle}</text>
  <rect x="52" y="218" width="616" height="72" rx="12" fill="#1a2320"/>
  <text x="72" y="262" fill="#4cc396" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="23" font-weight="700">${safeMetrics}</text>
  <text x="52" y="336" fill="#f0a156" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="15" font-weight="600">${safeNote}</text>
  <text x="668" y="370" text-anchor="end" fill="#8b9b93" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13">Myrte · Bouger à son rythme</text>
</svg>`;
}

export function buildSessionStorySummary(session: SessionRecord): StoryCardGeneratorProps {
  const statusBadge =
    session.status === 'completed_adapted'
      ? session.usedPlanB
        ? 'Sauvée via Plan de secours'
        : 'Séance adaptée'
      : session.status === 'completed_plus'
        ? 'Séance Fait +'
        : 'Séance validée';

  const kmPart = session.actualKm > 0 ? `${session.actualKm} km · ` : '';
  const elevPart = session.actualElevationM > 0 ? `${session.actualElevationM} m D+ · ` : '';
  const feelPart =
    session.feelingScale !== undefined
      ? `Ressenti ${session.feelingScale > 0 ? `+${session.feelingScale}` : session.feelingScale} / 5`
      : 'Régularité sans pression';

  return {
    title: session.title,
    subtitle: `${session.sportLabel} · ${session.dayLabel}`,
    badgeText: statusBadge,
    metricsLine: `${kmPart}${session.actualMinutes || session.plannedMinutes} min · ${elevPart}Myrte V2`,
    highlightNote: feelPart,
  };
}

export function StoryCardGenerator(props: StoryCardGeneratorProps): JSX.Element {
  const [sharedToCircle, setSharedToCircle] = useState(false);

  const handleDownload = (): void => {
    const svg = buildStorySvgContent(props);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'myrte-carte-visuelle.svg';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <Card
      padding="md"
      variant="highlight"
      data-myrte-screen="Carte visuelle Story"
      data-myrte-type="card"
      data-myrte-label="Générateur de Carte Visuelle"
    >
      <div className="proto-inline-between">
        <StatusBadge tone="brand">{props.badgeText}</StatusBadge>
        {props.onClose ? (
          <Button variant="ghost" size="sm" onClick={props.onClose}>
            Fermer
          </Button>
        ) : null}
      </div>

      <div className="proto-story-preview proto-mt-2">
        <div className="proto-story-preview__title">{props.title}</div>
        <div className="proto-story-preview__sub">{props.subtitle}</div>
        <div className="proto-story-preview__metrics myrte-tabular">{props.metricsLine}</div>
        <div className="proto-story-preview__note">{props.highlightNote}</div>
      </div>

      <div className="proto-actions-row proto-mt-3">
        <Button
          variant="primary"
          size="sm"
          icon={<DownloadIcon size={15} />}
          onClick={handleDownload}
        >
          Télécharger la carte (.svg)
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
      </div>
    </Card>
  );
}
