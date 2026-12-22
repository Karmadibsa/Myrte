import { useRef, useState, type ComponentType } from 'react';

/**
 * Tiroir chargé au premier appui : il ne pèse rien sur le premier affichage. Si son fichier
 * n'arrive pas (hors ligne), l'écran reste en place avec sa saisie, et un message le dit.
 */
export function useLazySheet<P>(load: () => Promise<ComponentType<P>>) {
  const [Sheet, setSheet] = useState<ComponentType<P> | null>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const loadingRef = useRef(false);

  async function show() {
    setFailed(false);
    if (Sheet) return setOpen(true);
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const loaded = await load();
      setSheet(() => loaded);
      setOpen(true);
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
    }
  }

  return { Sheet, open, failed, show: () => void show(), hide: () => setOpen(false) };
}
