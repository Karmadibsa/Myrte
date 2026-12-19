import { useEffect, useRef, useState, type CSSProperties, type JSX, type ReactNode } from 'react';
import { motion, prefersReducedMotion } from './tokens';

/**
 * Présence : garde un élément monté le temps de son animation de sortie.
 * `state` vaut `enter` (apparition), `idle` (affiché) ou `exit` (sortie en cours).
 * Rouvrir pendant la sortie annule la sortie : rien ne se fige.
 */
export function usePresence(
  open: boolean,
  exitMs: number = motion.dur.fast,
): { mounted: boolean; state: 'enter' | 'idle' | 'exit' } {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
      return;
    }
    if (!mounted) return;
    if (prefersReducedMotion()) {
      setMounted(false);
      return;
    }
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, exitMs);
    return () => window.clearTimeout(timer);
  }, [open, mounted, exitMs]);

  return { mounted: open || mounted, state: leaving ? 'exit' : open ? 'enter' : 'idle' };
}

export type CollapseProps = {
  open: boolean;
  children: ReactNode;
  id?: string;
  className?: string;
};

/** Bloc qui se déplie et se replie en douceur ; le contenu reste monté (l'état est conservé). */
export function Collapse({ open, children, id, className }: CollapseProps): JSX.Element {
  return (
    <div
      id={id}
      className={['m-collapse', className].filter(Boolean).join(' ')}
      data-open={open}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="m-collapse-inner">{children}</div>
    </div>
  );
}

export type RevealProps = {
  children: ReactNode;
  /** Rang dans la chorégraphie : décale l'apparition de `index × --m-stagger`. */
  index?: number;
  className?: string;
};

/** Apparition progressive d'un bloc, avec un décalage optionnel par rang. */
export function Reveal({ children, index = 0, className }: RevealProps): JSX.Element {
  const style = { '--i': Math.min(index, 8) } as CSSProperties;
  return (
    <div className={['m-rise', className].filter(Boolean).join(' ')} style={style}>
      {children}
    </div>
  );
}

/** Garde la dernière valeur non nulle : utile pour animer la sortie d'un contenu qui disparaît. */
export function useLastDefined<T>(value: T | null | undefined): T | null {
  const ref = useRef<T | null>(null);
  if (value != null) ref.current = value;
  return value ?? ref.current;
}
