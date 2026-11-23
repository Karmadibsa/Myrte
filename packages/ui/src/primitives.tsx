import { useId, useState, type ButtonHTMLAttributes, type JSX, type ReactNode } from 'react';
import { ChevronDownIcon } from './icons';

export interface FeedbackTargetProps {
  'data-myrte-screen'?: string;
  'data-myrte-type'?: string;
  'data-myrte-label'?: string;
}

export type ToneVariant = 'brand' | 'success' | 'warning' | 'info' | 'danger' | 'neutral';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, FeedbackTargetProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps): JSX.Element {
  const classes = [
    'myrte-btn',
    `myrte-btn--${variant}`,
    `myrte-btn--${size}`,
    fullWidth ? 'myrte-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {icon}
      <span>{children}</span>
    </button>
  );
}

export interface CardProps extends FeedbackTargetProps {
  variant?: 'default' | 'subtle' | 'highlight';
  padding?: 'sm' | 'md' | 'lg';
  as?: 'section' | 'article' | 'div';
  className?: string;
  children: ReactNode;
}

export function Card({
  variant = 'default',
  padding = 'md',
  as: Tag = 'div',
  className = '',
  children,
  ...rest
}: CardProps): JSX.Element {
  const classes = [
    'myrte-card',
    variant !== 'default' ? `myrte-card--${variant}` : '',
    `myrte-card--pad-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}

export interface StatusBadgeProps extends FeedbackTargetProps {
  tone?: ToneVariant;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function StatusBadge({
  tone = 'neutral',
  icon,
  className = '',
  children,
  ...rest
}: StatusBadgeProps): JSX.Element {
  return (
    <span className={`myrte-badge myrte-badge--${tone} ${className}`.trim()} {...rest}>
      {icon}
      <span>{children}</span>
    </span>
  );
}

export interface StatTileProps extends FeedbackTargetProps {
  label: string;
  value: string;
  meta?: string;
  tone?: 'brand' | 'success' | 'warning' | 'info' | 'neutral';
  icon?: ReactNode;
}

export function StatTile({
  label,
  value,
  meta,
  tone = 'neutral',
  icon,
  ...rest
}: StatTileProps): JSX.Element {
  return (
    <div className="myrte-stat" {...rest}>
      <div className="myrte-stat__top">
        <span>{label}</span>
        {icon}
      </div>
      <div
        className={`myrte-stat__value ${tone !== 'neutral' ? `myrte-stat__value--${tone}` : ''}`.trim()}
      >
        {value}
      </div>
      {meta ? <div className="myrte-stat__meta">{meta}</div> : null}
    </div>
  );
}

export interface DisclosurePanelProps extends FeedbackTargetProps {
  title: string;
  icon?: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function DisclosurePanel({
  title,
  icon,
  badge,
  defaultOpen = false,
  children,
  ...rest
}: DisclosurePanelProps): JSX.Element {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={`myrte-disclosure ${open ? 'myrte-disclosure--open' : ''}`.trim()} {...rest}>
      <button
        type="button"
        className="myrte-disclosure__trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="myrte-disclosure__title">
          {icon}
          <span>{title}</span>
          {badge}
        </span>
        <ChevronDownIcon
          size={16}
          className={`myrte-disclosure__chevron ${open ? 'myrte-disclosure__chevron--open' : ''}`.trim()}
        />
      </button>
      <div id={panelId} className="myrte-disclosure__collapse" aria-hidden={!open}>
        <div className="myrte-disclosure__collapse-inner">
          <div className="myrte-disclosure__body">{children}</div>
        </div>
      </div>
    </div>
  );
}
