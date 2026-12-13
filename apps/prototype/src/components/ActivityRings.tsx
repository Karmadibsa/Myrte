import { useId, type JSX } from 'react';
import {
  buildRingsAriaLabel,
  computeRingArcs,
  type ActivityRingInput,
  type RingTone,
} from '../analytics/activity-rings';

export type { ActivityRingInput };

export interface ActivityRingsProps {
  items: readonly ActivityRingInput[];
  size?: 'sm' | 'md';
  title?: string;
}

const TONE_COLOR_VAR: Record<RingTone, string> = {
  brand: 'var(--color-brand)',
  success: 'var(--color-success)',
  info: 'var(--color-info)',
  warning: 'var(--color-warning)',
};

export function ActivityRings({ items, size = 'md', title }: ActivityRingsProps): JSX.Element {
  const uid = useId();
  const strokeWidth = size === 'sm' ? 12 : 13;
  const rings = computeRingArcs(items, strokeWidth);
  const ariaLabel = buildRingsAriaLabel(items);
  const svgSize = size === 'sm' ? 128 : 156;
  const overflowShadowId = `${uid}-overflow-shadow`;

  return (
    <div className={`proto-rings proto-rings--${size}`}>
      <div className="proto-rings__graphic">
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 156 156"
          role="img"
          aria-label={ariaLabel}
          className="proto-rings__svg"
        >
          <defs>
            <filter id={overflowShadowId} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="1.5"
                dy="0"
                stdDeviation="1.8"
                floodColor="#000000"
                floodOpacity="0.34"
              />
            </filter>
          </defs>

          <g transform="rotate(-90 78 78)">
            {rings.map((ring) => {
              const stroke = TONE_COLOR_VAR[ring.tone];
              return (
                <g key={ring.id}>
                  <circle
                    cx="78"
                    cy="78"
                    r={ring.radius}
                    fill="none"
                    stroke={stroke}
                    strokeOpacity={0.14}
                    strokeWidth={ring.strokeWidth}
                  />
                  {ring.clampedPct > 0 ? (
                    <circle
                      cx="78"
                      cy="78"
                      r={ring.radius}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={ring.strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={ring.circumference}
                      strokeDashoffset={ring.baseOffset}
                      className="proto-rings__arc"
                    />
                  ) : null}
                  {ring.hasOverflow ? (
                    <circle
                      cx="78"
                      cy="78"
                      r={ring.radius}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={ring.strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={ring.circumference}
                      strokeDashoffset={ring.overflowOffset}
                      filter={`url(#${overflowShadowId})`}
                      className="proto-rings__arc"
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="proto-rings__legend">
        {title ? <div className="proto-rings__heading">{title}</div> : null}
        <ul className="proto-rings__list">
          {rings.map((ring) => (
            <li key={ring.id} className="proto-rings__row">
              <span
                className="proto-rings__dot"
                style={{ backgroundColor: TONE_COLOR_VAR[ring.tone] }}
                aria-hidden="true"
              />
              <div className="proto-rings__text">
                <span className="proto-rings__label">{ring.label}</span>
                <span className="proto-rings__meta">{ring.metaText}</span>
              </div>
              <strong className="proto-rings__value myrte-tabular">{ring.valueText}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
