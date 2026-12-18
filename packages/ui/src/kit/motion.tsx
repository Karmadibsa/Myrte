import { useLayoutEffect, useRef } from 'react';

const DURATION = 240;
const EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DIGIT = /^[0-9]$/;
const frNumber = new Intl.NumberFormat('fr-FR');

function defaultFormat(n: number): string {
  return frNumber.format(n);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function setCells(strip: HTMLElement, glyphs: string[]): void {
  strip.replaceChildren(
    ...glyphs.map((g) => {
      const cell = document.createElement('span');
      cell.className = 'k-num-cell';
      cell.textContent = g;
      return cell;
    }),
  );
}

type DigitProps = { char: string; dir: number };

/** Une colonne de chiffre : défile de l'ancien au nouveau glyphe, interruptible. */
function Digit({ char, dir }: DigitProps) {
  const stripRef = useRef<HTMLSpanElement>(null);
  const shown = useRef<string | null>(null);
  const cells = useRef<string[]>([]);
  const anim = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const prev = shown.current;
    if (prev === char) return;
    shown.current = char;

    // Premier affichage ou mouvement réduit : pas d'animation.
    if (prev === null || prefersReducedMotion()) {
      anim.current?.cancel();
      anim.current = null;
      cells.current = [char];
      setCells(strip, [char]);
      return;
    }

    // Reprise depuis la position courante si une animation tourne encore.
    let glyph = prev;
    let pos = 0;
    const running = anim.current;
    if (running) {
      const h = strip.offsetHeight / 2;
      const t = h ? new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42 / h : 0;
      const idx = Math.abs(t) < Math.abs(1 + t) ? 0 : 1;
      glyph = cells.current[idx] ?? prev;
      pos = Math.max(-1, Math.min(1, idx + t));
      running.onfinish = null;
      running.cancel();
      anim.current = null;
    }

    const up = dir >= 0;
    const list = up ? [glyph, char] : [char, glyph];
    const start = up ? pos : pos - 1;
    const end = up ? -1 : 0;
    cells.current = list;
    setCells(strip, list);
    const a = strip.animate(
      [{ transform: `translateY(${start * 50}%)` }, { transform: `translateY(${end * 50}%)` }],
      { duration: DURATION, easing: EASING },
    );
    anim.current = a;
    a.onfinish = () => {
      anim.current = null;
      cells.current = [char];
      setCells(strip, [char]);
    };
  }, [char, dir]);

  useLayoutEffect(
    () => () => {
      anim.current?.cancel();
    },
    [],
  );

  return (
    <span className="k-num-d">
      <span className="k-num-sizer">0</span>
      <span className="k-num-strip" ref={stripRef} />
    </span>
  );
}

export type AnimatedNumberProps = {
  value: number | null;
  format?: (n: number) => string;
  className?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
};

/** Nombre à rouleaux : chaque chiffre qui change défile dans le sens de la variation (240 ms). */
export function AnimatedNumber({
  value,
  format = defaultFormat,
  className,
  'aria-hidden': ariaHidden,
}: AnimatedNumberProps) {
  const prevValue = useRef<number | null>(null);
  const dir =
    value !== null && prevValue.current !== null ? Math.sign(value - prevValue.current) : 0;

  useLayoutEffect(() => {
    prevValue.current = value;
  }, [value]);

  if (value === null) return null;
  const text = format(value);
  const chars = Array.from(text);
  const last = chars.length - 1;
  const rootProps = ariaHidden === undefined ? {} : { 'aria-hidden': ariaHidden };

  return (
    <span className={className ? `k-num ${className}` : 'k-num'} {...rootProps}>
      <span className="k-num-sr">{text}</span>
      <span className="k-num-rolls" aria-hidden="true">
        {chars.map((c, i) => {
          // Clé par rang depuis la droite : les unités gardent leur colonne quand la longueur change.
          const key = last - i;
          return DIGIT.test(c) ? (
            <Digit key={key} char={c} dir={dir} />
          ) : (
            <span key={key} className="k-num-fixed">
              {c}
            </span>
          );
        })}
      </span>
    </span>
  );
}
