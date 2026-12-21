import { ChevronLeftIcon } from '@myrte/ui';
import { useEffect, useRef, type ReactNode } from 'react';

/** Un détail ou un formulaire prend la place de la liste : une seule chose à l'écran. */
export function SubView({
  back,
  onBack,
  title,
  children,
}: {
  back: string;
  onBack: () => void;
  title: string;
  children: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="ak-stack ak-subview">
      <button type="button" className="ak-back" onClick={onBack}>
        <ChevronLeftIcon size={18} />
        {back}
      </button>
      <h1 ref={headingRef} tabIndex={-1} className="h1 ak-subtitle">
        {title}
      </h1>
      {children}
    </div>
  );
}
