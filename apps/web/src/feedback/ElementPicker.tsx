import { useEffect, useRef, useState } from 'react';
import { describeElement } from './element-path';

interface ElementPickerProps {
  routePath: string;
  onPick: (path: string | null) => void;
  onCancel: () => void;
}

/** Mode de sélection : contour orange au survol ou au toucher, le clic ne déclenche rien. */
export function ElementPicker({ routePath, onPick, onCancel }: ElementPickerProps) {
  const [box, setBox] = useState<DOMRect | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (target: EventTarget | null): target is Element =>
      target instanceof Element && !bar.current?.contains(target);

    const move = (event: Event) => {
      const point = 'touches' in event ? (event as TouchEvent).touches[0] : (event as MouseEvent);
      if (!point) return;
      const el = document.elementFromPoint(point.clientX, point.clientY);
      setBox(outside(el) ? el.getBoundingClientRect() : null);
    };
    const click = (event: Event) => {
      if (!outside(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      onPick(describeElement(event.target, routePath));
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel();
      }
    };
    document.addEventListener('mousemove', move, true);
    document.addEventListener('touchstart', move, { capture: true, passive: true });
    document.addEventListener('click', click, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('mousemove', move, true);
      document.removeEventListener('touchstart', move, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [routePath, onPick, onCancel]);

  return (
    <>
      {box ? (
        <div
          className="fb-pick-box"
          aria-hidden="true"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ) : null}
      <div ref={bar} className="fb-pick-bar" role="dialog" aria-label="Choisir l’élément concerné">
        <p>Touchez l’élément concerné.</p>
        <button type="button" className="btn soft" onClick={() => onPick(null)}>
          Pas d’élément précis
        </button>
        <button type="button" className="btn soft" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </>
  );
}
