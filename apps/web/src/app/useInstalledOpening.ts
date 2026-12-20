import { useEffect } from 'react';
import { recordInstallEvent } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { readInstallEnv } from './install-gate';

const FLAG = 'myrte.install.opened.v1';

/** Compte une seule fois, par appareil, la première ouverture en appli installée sur téléphone. */
export function useInstalledOpening(): void {
  useEffect(() => {
    const env = readInstallEnv('/');
    if (!env.phone || !env.standalone) return;
    try {
      if (window.localStorage.getItem(FLAG) !== null) return;
      window.localStorage.setItem(FLAG, '1');
    } catch {
      return;
    }
    void recordInstallEvent(supabase, 'installed').then(
      () => undefined,
      () => undefined,
    );
  }, []);
}
