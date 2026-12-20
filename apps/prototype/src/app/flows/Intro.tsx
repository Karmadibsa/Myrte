/* Première ouverture de l'application : la grande baie (le plan prévu), puis la petite prend
   le relais (le Plan B), puis le nom. Moins de 3 s, passable, jamais jouée en mouvement réduit.
   Seuls transform et opacity bougent. */
import { useCallback, useEffect, useRef, useState, type JSX } from 'react';

const SEEN_KEY = 'myrte.maquette.intro.v1';
const DURATION_MS = 2900;

function shouldPlay(): boolean {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return window.localStorage.getItem(SEEN_KEY) === null;
  } catch {
    return false;
  }
}

export function Intro(): JSX.Element | null {
  const [open, setOpen] = useState(shouldPlay);
  const skip = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    try {
      window.localStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* stockage indisponible */
    }
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    skip.current?.focus();
    const timer = window.setTimeout(close, DURATION_MS);
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  if (!open) return null;
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Myrte">
      <div className="intro-berries" aria-hidden="true">
        <span className="intro-big" />
        <span className="intro-small" />
      </div>
      <p className="intro-name" aria-hidden="true">
        {Array.from('Myrte', (letter, i) => (
          <span key={i} style={{ ['--i' as string]: i }}>
            {letter}
          </span>
        ))}
      </p>
      <p className="intro-line">Un imprévu ? Ton Plan B prend le relais.</p>
      <button type="button" className="btn line intro-skip" ref={skip} onClick={close}>
        Passer
      </button>
    </div>
  );
}
