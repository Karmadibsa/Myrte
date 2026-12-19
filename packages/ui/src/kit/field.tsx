/* Famille « Champs et listes groupées » du kit « Myrte calme ». Styles dans field.css. */
import { useId, useState, type ComponentType, type JSX, type ReactNode } from 'react';

const cx = (...parts: Array<string | false | undefined>): string => parts.filter(Boolean).join(' ');

/* ---------- FormGroup ---------- */

export type FormGroupProps = {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
  id?: string;
  titleAs?: 'h2' | 'h3' | 'p';
};

/** Section de liste groupée : titre discret, groupe arrondi aux filets inset, note de pied. */
export function FormGroup({
  title,
  footer,
  children,
  id,
  titleAs = 'h2',
}: FormGroupProps): JSX.Element {
  const auto = useId();
  const base = id ?? auto;
  const titleId = `${base}-title`;
  const footerId = `${base}-footer`;
  const Title = titleAs;
  return (
    <section className="k-section" id={id}>
      {title ? (
        <Title className="k-section-title" id={titleId}>
          {title}
        </Title>
      ) : null}
      <div
        className="k-group"
        role="group"
        {...(title ? { 'aria-labelledby': titleId } : {})}
        {...(footer ? { 'aria-describedby': footerId } : {})}
      >
        {children}
      </div>
      {footer ? (
        <p className="k-section-footer" id={footerId}>
          {footer}
        </p>
      ) : null}
    </section>
  );
}

/* ---------- Icônes ---------- */

function ErrorIcon(): JSX.Element {
  return (
    <svg
      className="k-error-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.9" fill="currentColor" />
    </svg>
  );
}

function Chevron(): JSX.Element {
  return (
    <svg
      className="k-chevron"
      width="8"
      height="14"
      viewBox="0 0 8 14"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M1.5 1.5 7 7l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [error ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

function Notes({
  id,
  hint,
  error,
}: {
  id: string;
  hint?: string;
  error?: string;
}): JSX.Element | null {
  if (!hint && !error) return null;
  return (
    <>
      {error ? (
        <p className="k-error" id={`${id}-error`} role="alert">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
      {hint ? (
        <p className="k-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </>
  );
}

/* ---------- TextFieldRow ---------- */

export type TextFieldRowProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'url' | 'search';
  type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'search' | 'number';
  autoComplete?: string;
  maxLength?: number;
  suffix?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
};

/** Ligne de champ texte d'un FormGroup : libellé au-dessus, suffixe, aide et erreur liées. */
export function TextFieldRow({
  id,
  label,
  value,
  onChange,
  placeholder,
  inputMode,
  type = 'text',
  autoComplete,
  maxLength,
  suffix,
  hint,
  error,
  disabled,
}: TextFieldRowProps): JSX.Element {
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className={cx('k-row k-field', Boolean(error) && 'is-error', disabled && 'is-disabled')}>
      <label className="k-label" htmlFor={id}>
        {label}
      </label>
      <div className="k-input-wrap">
        <input
          className="k-input"
          id={id}
          type={isPassword && shown ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
        />
        {suffix ? (
          <span className="k-suffix" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
        {isPassword ? (
          <button
            type="button"
            className="k-reveal"
            aria-pressed={shown}
            onClick={() => setShown((current) => !current)}
          >
            {shown ? 'Masquer' : 'Afficher'}
            <span className="k-sr"> le mot de passe</span>
          </button>
        ) : null}
      </div>
      <Notes id={id} {...(hint ? { hint } : {})} {...(error ? { error } : {})} />
    </div>
  );
}

/* ---------- TextAreaRow ---------- */

export type TextAreaRowProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  hint?: string;
};

/** Ligne de zone de texte d'un FormGroup, avec compteur « n / max » quand une limite existe. */
export function TextAreaRow({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  rows = 3,
  hint,
}: TextAreaRowProps): JSX.Element {
  return (
    <div className="k-row k-field">
      <label className="k-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        className="k-input k-textarea"
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={rows}
        aria-describedby={describedBy(id, hint)}
      />
      {hint || maxLength ? (
        <div className="k-foot">
          {hint ? (
            <p className="k-hint" id={`${id}-hint`}>
              {hint}
            </p>
          ) : (
            <span />
          )}
          {maxLength ? (
            <span className="k-count">
              {value.length} / {maxLength}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- NavRow ---------- */

export type NavLinkComponent = ComponentType<{
  to: string;
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
}>;

export type NavRowProps = {
  label: string;
  detail?: string;
  icon?: ReactNode;
  href?: string;
  onClick?: () => void;
  as?: NavLinkComponent;
};

/** Ligne de liste cliquable avec valeur courante et chevron ; lien si href, sinon bouton. */
export function NavRow({
  label,
  detail,
  icon,
  href,
  onClick,
  as: LinkAs,
}: NavRowProps): JSX.Element {
  const inner = (
    <>
      {icon ? (
        <span className="k-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="k-nav-label">{label}</span>
      {detail ? <span className="k-detail">{detail}</span> : null}
      <Chevron />
    </>
  );
  const handlers = onClick ? { onClick } : {};
  if (href !== undefined && LinkAs) {
    return (
      <LinkAs to={href} className="k-row k-nav" {...handlers}>
        {inner}
      </LinkAs>
    );
  }
  if (href !== undefined) {
    return (
      <a className="k-row k-nav" href={href} {...handlers}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className="k-row k-nav" {...handlers}>
      {inner}
    </button>
  );
}

/* ---------- InfoRow ---------- */

/** Ligne d'information en lecture seule : libellé à gauche, valeur grise à droite. */
export function InfoRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="k-row k-info">
      <span className="k-info-label">{label}</span>
      <span className="k-info-value">{value}</span>
    </div>
  );
}
