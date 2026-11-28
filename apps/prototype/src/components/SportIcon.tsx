import type { JSX } from 'react';
import {
  BikeIcon,
  CompassIcon,
  DumbbellIcon,
  FootprintsIcon,
  MountainIcon,
  WavesIcon,
} from '@myrte/ui';
import type { SportId } from '../data/cercle-axel-seed';

export interface SportIconProps {
  sportId: SportId;
  size?: number;
  className?: string;
}

export function SportIcon({ sportId, size = 16, className }: SportIconProps): JSX.Element {
  const iconProps = { size, ...(className ? { className } : {}) };
  switch (sportId) {
    case 'running':
    case 'walking':
      return <FootprintsIcon {...iconProps} />;
    case 'trail':
      return <MountainIcon {...iconProps} />;
    case 'cycling':
      return <BikeIcon {...iconProps} />;
    case 'swimming':
      return <WavesIcon {...iconProps} />;
    case 'strength':
      return <DumbbellIcon {...iconProps} />;
    case 'other':
      return <CompassIcon {...iconProps} />;
  }
}

export function getShortDayCode(dayLabel: string): string {
  const lower = dayLabel.trim().toLowerCase();
  if (lower.startsWith('lun')) return 'LUN';
  if (lower.startsWith('mar')) return 'MAR';
  if (lower.startsWith('mer')) return 'MER';
  if (lower.startsWith('jeu')) return 'JEU';
  if (lower.startsWith('ven')) return 'VEN';
  if (lower.startsWith('sam')) return 'SAM';
  if (lower.startsWith('dim')) return 'DIM';
  if (lower.startsWith('banque') || lower.startsWith('libre')) return 'LIBRE';
  if (lower.startsWith('demain')) return 'DEM';
  return dayLabel.trim().slice(0, 3).toUpperCase();
}

export function cleanDayLabel(dayLabel: string): string {
  return dayLabel.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

export function cleanTimeCueLabel(timeCueLabel: string): string {
  return timeCueLabel.replace(/\s*·\s*Heure fixe/i, '').trim();
}
