import type { JSX, SVGProps } from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

function SvgBase({
  size = 18,
  className,
  children,
  ...rest
}: IconProps & SVGProps<SVGSVGElement>): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export interface LogoMarkProps extends IconProps {
  variant?: 'badge' | 'standalone';
}

export function MyrteLogoMark({
  size = 28,
  className,
  variant = 'badge',
}: LogoMarkProps): JSX.Element {
  if (variant === 'standalone') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <path d="M16 27V11" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path
          d="M15.2 21C9.5 20.8 5.6 16.6 5.8 10.6C11.5 10.6 15.5 14.8 15.2 21Z"
          fill="currentColor"
        />
        <path
          d="M16.8 17.4C22.5 17.2 26.4 13 26.2 7C20.5 7 16.5 11.2 16.8 17.4Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="var(--color-brand)" />
      <path
        d="M16 24.5V12.5"
        stroke="var(--color-brand-on)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M15.4 19.6C10.9 19.4 7.8 16.1 8 11.4C12.5 11.4 15.6 14.7 15.4 19.6Z"
        fill="var(--color-brand-on)"
      />
      <path
        d="M16.6 16.8C21.1 16.6 24.2 13.3 24 8.6C19.5 8.6 16.4 11.9 16.6 16.8Z"
        fill="var(--color-brand-on)"
      />
    </svg>
  );
}

export interface BrandLockupProps {
  size?: number;
  label?: string;
  className?: string;
}

export function MyrteBrandLockup({
  size = 24,
  label = 'Myrte',
  className,
}: BrandLockupProps): JSX.Element {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${Math.max(8, Math.round(size * 0.35))}px`,
        fontWeight: 700,
        letterSpacing: '-0.02em',
      }}
    >
      <MyrteLogoMark size={size} />
      <span>{label}</span>
    </span>
  );
}

export function CalendarCheckIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
    </SvgBase>
  );
}

export function UsersIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </SvgBase>
  );
}

export function TargetIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </SvgBase>
  );
}

export function BarChartIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M3 3v18h18" />
      <path d="M18 17V9M13 17V5M8 17v-3" />
    </SvgBase>
  );
}

export function UserIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </SvgBase>
  );
}

export function SunIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </SvgBase>
  );
}

export function MoonIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </SvgBase>
  );
}

export function MonitorIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </SvgBase>
  );
}

export function SmartphoneIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" />
    </SvgBase>
  );
}

export function CrosshairIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M22 12h-4M6 12H2M12 6V2M12 22v-4" />
    </SvgBase>
  );
}

export function ArrowRightIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </SvgBase>
  );
}

export function ChevronDownIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m6 9 6 6 6-6" />
    </SvgBase>
  );
}

export function XIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M18 6 6 18M6 6l12 12" />
    </SvgBase>
  );
}

export function PlusIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M5 12h14M12 5v14" />
    </SvgBase>
  );
}

export function SparklesIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </SvgBase>
  );
}

export function ShieldCheckIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </SvgBase>
  );
}

export function CheckCircleIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </SvgBase>
  );
}

export function TrendingUpIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m22 7-8.5 8.5-5-5L2 17" />
      <path d="M16 7h6v6" />
    </SvgBase>
  );
}

export function RefreshCwIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </SvgBase>
  );
}

export function CalendarClockIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />
      <path d="M16 2v4M8 2v4M3 10h5" />
      <circle cx="16" cy="16" r="6" />
      <path d="M16 14v2l1.5 1.5" />
    </SvgBase>
  );
}

export function PauseCircleIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M10 15V9M14 15V9" />
    </SvgBase>
  );
}

export function ZapIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </SvgBase>
  );
}

export function BookOpenIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </SvgBase>
  );
}

export function LightbulbIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6M10 22h4" />
    </SvgBase>
  );
}

export function CloudRainIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M16 14v6M8 14v6M12 16v6" />
    </SvgBase>
  );
}

export function ClockIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </SvgBase>
  );
}

export function HeartHandshakeIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </SvgBase>
  );
}

export function FlameIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </SvgBase>
  );
}

export function AwardIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </SvgBase>
  );
}

export function StarIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </SvgBase>
  );
}

export function MapPinIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </SvgBase>
  );
}

export function FootprintsIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z" />
      <path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z" />
      <path d="M16 17h4M4 13h4" />
    </SvgBase>
  );
}

export function MountainIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
    </SvgBase>
  );
}

export function BikeIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="18.5" cy="17.5" r="3.5" />
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="15" cy="5" r="1" />
      <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
    </SvgBase>
  );
}

export function WavesIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
      <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
    </SvgBase>
  );
}

export function DumbbellIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m6.5 6.5 11 11M21 21l-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7" />
    </SvgBase>
  );
}

export function CompassIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </SvgBase>
  );
}

export function BugIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m8 2 1.88 1.88M14.12 3.88 16 2" />
      <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
      <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" />
      <path d="M12 20v-9M6.53 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M20.97 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4" />
    </SvgBase>
  );
}

export function SendIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </SvgBase>
  );
}

export function EyeIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </SvgBase>
  );
}

export function DownloadIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </SvgBase>
  );
}

export function TrashIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </SvgBase>
  );
}

export function CopyIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </SvgBase>
  );
}

export function MessageSquareIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </SvgBase>
  );
}

export function ThumbsUpIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z" />
    </SvgBase>
  );
}

export function LockIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </SvgBase>
  );
}

export function AlertCircleIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </SvgBase>
  );
}

export function CheckSquareIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </SvgBase>
  );
}

export function SlidersIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </SvgBase>
  );
}

export function ShareIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
      <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
    </SvgBase>
  );
}

export function QrCodeIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect width="5" height="5" x="3" y="3" rx="1" />
      <rect width="5" height="5" x="16" y="3" rx="1" />
      <rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1" />
    </SvgBase>
  );
}

export function RotateCcwIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </SvgBase>
  );
}

export function HeartIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </SvgBase>
  );
}

export function FilterIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </SvgBase>
  );
}

export function MoreHorizontalIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="19" cy="12" r="1" fill="currentColor" />
      <circle cx="5" cy="12" r="1" fill="currentColor" />
    </SvgBase>
  );
}

export function ChevronRightIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m9 18 6-6-6-6" />
    </SvgBase>
  );
}

export function ChevronLeftIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="m15 18-6-6 6-6" />
    </SvgBase>
  );
}

export function HelpCircleIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" x2="12.01" y1="17" y2="17" />
    </SvgBase>
  );
}

export function BellIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </SvgBase>
  );
}

export function PaletteIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </SvgBase>
  );
}

export function ImageIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </SvgBase>
  );
}

export function LogOutIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </SvgBase>
  );
}

export function WifiOffIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M12 20h.01" />
      <path d="M8.5 16.429a5 5 0 0 1 7 0" />
      <path d="M5 12.859a10 10 0 0 1 5.17-2.69" />
      <path d="M19 12.859a10 10 0 0 0-2.007-1.523" />
      <path d="M2 8.82a15 15 0 0 1 4.177-2.643" />
      <path d="M22 8.82a15 15 0 0 0-11.288-3.764" />
      <path d="m2 2 20 20" />
    </SvgBase>
  );
}

export function EditIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </SvgBase>
  );
}

export function FlagIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" x2="4" y1="22" y2="15" />
    </SvgBase>
  );
}

export function UserXIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="17" x2="22" y1="8" y2="13" />
      <line x1="22" x2="17" y1="8" y2="13" />
    </SvgBase>
  );
}

export function UserPlusIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" x2="19" y1="8" y2="14" />
      <line x1="22" x2="16" y1="11" y2="11" />
    </SvgBase>
  );
}

export function FileTextIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" x2="8" y1="13" y2="13" />
      <line x1="16" x2="8" y1="17" y2="17" />
      <line x1="10" x2="8" y1="9" y2="9" />
    </SvgBase>
  );
}

export function CameraIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </SvgBase>
  );
}

export function ScaleIcon(props: IconProps): JSX.Element {
  return (
    <SvgBase {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 9a4 4 0 0 1 8 0" />
      <path d="M12 9l2-2" />
    </SvgBase>
  );
}
