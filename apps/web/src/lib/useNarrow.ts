import { useEffect, useState } from 'react';

const NARROW = '(max-width: 640px)';

/** Vrai sur un écran de téléphone, et tenu à jour si la fenêtre change de taille. */
export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false);
  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}
