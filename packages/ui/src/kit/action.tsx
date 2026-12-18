/* Famille « Actions et repères » du kit : boutons, barre du haut, grand titre,
   progression, bandeau d'information et état vide. Styles dans action.css. */
import type { ButtonHTMLAttributes, JSX, ReactNode } from 'react';

function cx(...parts: Array<string | false | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'danger';
export type ButtonSize = 'l' | 'm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  block?: boolean | undefined;
  icon?: ReactNode | undefined;
  busy?: boolean | undefined;
  children: ReactNode;
}

/** Bouton d'action : quatre variantes, deux tailles, état occupé qui garde son libellé. */
export function Button({
  variant = 'primary',
  size = 'l',
  block,
  icon,
  busy,
  children,
  className,
  type = 'button',
  disabled,
  onClick,
  ...props
}: ButtonProps): JSX.Element {
  return (
    <button
      {...props}
      type={type}
      className={cx(
        'k-btn',
        `k-btn-${variant}`,
        `k-btn-${size}`,
        block && 'k-btn-block',
        className,
      )}
      disabled={disabled}
      aria-busy={busy ? true : undefined}
      onClick={busy ? (e) => e.preventDefault() : onClick}
    >
      {busy ? (
        <span className="k-spin" aria-hidden="true" />
      ) : icon ? (
        <span className="k-btn-ic" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="k-btn-label">{children}</span>
    </button>
  );
}

export interface TopBarProps {
  title?: ReactNode | undefined;
  leading?: ReactNode | undefined;
  trailing?: ReactNode | undefined;
  sticky?: boolean | undefined;
}

/** Barre du haut de 52 px : titre centré, boutons à gauche et à droite, fond flouté. */
export function TopBar({ title, leading, trailing, sticky }: TopBarProps): JSX.Element {
  return (
    <header className={cx('k-top', sticky && 'k-top-sticky')}>
      <div className="k-top-side k-top-lead">{leading}</div>
      <div className="k-top-title">{title}</div>
      <div className="k-top-side k-top-trail">{trailing}</div>
    </header>
  );
}

export interface LargeTitleProps {
  children: ReactNode;
  eyebrow?: ReactNode | undefined;
  id?: string | undefined;
}

/** Grand titre de page (30 px gras) avec une ligne d'introduction facultative au-dessus. */
export function LargeTitle({ children, eyebrow, id }: LargeTitleProps): JSX.Element {
  return (
    <div className="k-lt">
      {eyebrow ? <p className="k-lt-eyebrow">{eyebrow}</p> : null}
      <h1 className="k-lt-title" id={id}>
        {children}
      </h1>
    </div>
  );
}

export interface ProgressStepsProps {
  current: number;
  total: number;
  label: string;
}

/** Barre de progression fine par étapes, avec le texte « n sur total ». */
export function ProgressSteps({ current, total, label }: ProgressStepsProps): JSX.Element {
  const max = Math.max(1, total);
  const now = Math.min(Math.max(0, current), max);
  return (
    <div className="k-prog">
      <div
        className="k-prog-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={now}
        aria-valuetext={`${now} sur ${max}`}
      >
        <div className="k-prog-fill" style={{ transform: `scaleX(${now / max})` }} />
      </div>
      <span className="k-prog-text" aria-hidden="true">
        {now} sur {max}
      </span>
    </div>
  );
}

export type NoticeTone = 'info' | 'success' | 'error';

export interface InlineNoticeProps {
  tone: NoticeTone;
  title?: ReactNode | undefined;
  children: ReactNode;
  action?: ReactNode | undefined;
}

function NoticeIcon({ tone }: { tone: NoticeTone }): JSX.Element {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (tone === 'success') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.7 2.7L16 9.8" />
      </svg>
    );
  }
  if (tone === 'error') {
    return (
      <svg {...common}>
        <path d="M12 3.5l9 16H3z" />
        <path d="M12 10v4.2M12 17.3v.01" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.7v.01" />
    </svg>
  );
}

/** Bandeau d'information, de réussite ou d'erreur, avec icône, texte et action facultative. */
export function InlineNotice({ tone, title, children, action }: InlineNoticeProps): JSX.Element {
  return (
    <div
      className={cx('k-notice', `k-notice-${tone}`)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <span className="k-notice-ic">
        <NoticeIcon tone={tone} />
      </span>
      <div className="k-notice-body">
        {title ? <p className="k-notice-title">{title}</p> : null}
        <p className="k-notice-text">{children}</p>
        {action ? <div className="k-notice-action">{action}</div> : null}
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  icon?: ReactNode | undefined;
  title: ReactNode;
  children?: ReactNode | undefined;
  action?: ReactNode | undefined;
}

/** État vide centré : icône dans un rond, titre, explication et action facultative. */
export function EmptyState({ icon, title, children, action }: EmptyStateProps): JSX.Element {
  return (
    <div className="k-empty">
      {icon ? (
        <span className="k-empty-ic" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <h2 className="k-empty-title">{title}</h2>
      {children ? <p className="k-empty-text">{children}</p> : null}
      {action ? <div className="k-empty-action">{action}</div> : null}
    </div>
  );
}
