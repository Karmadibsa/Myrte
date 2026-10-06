import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { flushOfflineMutations, getFailedMutations, getPendingMutationCount, retryFailedMutation } from './mutations';

export function OfflineSyncStatus() {
  const { user } = useAuth();
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState<Array<{ id: string; lastError?: string }>>([]);
  const [syncing, setSyncing] = useState(false);
  const syncingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setPending(0);
      setFailed([]);
      return;
    }
    setPending(await getPendingMutationCount(user.id));
    setFailed((await getFailedMutations(user.id)).map((item) => ({ id: item.id, lastError: item.lastError })));
  }, [user]);

  const sync = useCallback(async () => {
    if (!user || !navigator.onLine || syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      await flushOfflineMutations(supabase, user.id);
      await refresh();
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [refresh, user]);

  useEffect(() => {
    void refresh();
    if (user && navigator.onLine) void sync();
  }, [refresh, sync, user]);

  useEffect(() => {
    const onOnline = () => { setOnline(true); void sync(); };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [sync]);

  if (!user) return null;
  if (online && pending === 0 && failed.length === 0) return null;

  return <aside aria-live="polite" aria-label="État de synchronisation">
    {!online ? <p>Hors ligne. Les saisies compatibles sont conservées sur cet appareil pendant 7 jours.</p> : null}
    {pending > 0 ? <p>{pending} saisie{pending > 1 ? 's' : ''} en attente de synchronisation.{online ? ' Synchronisation automatique en cours ou à venir.' : ''}</p> : null}
    {failed.length > 0 ? <div>
      <p role="alert">{failed.length} saisie{failed.length > 1 ? 's' : ''} n’a pas pu être synchronisée automatiquement.</p>
      {failed.map((item) => <p key={item.id}>
        <button type="button" onClick={async () => { await retryFailedMutation(user.id, item.id); await sync(); }}>Réessayer</button>
        {item.lastError ? ` — ${item.lastError}` : ''}
      </p>)}
    </div> : null}
    {online && pending > 0 ? <button type="button" onClick={() => void sync()} disabled={syncing}>{syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}</button> : null}
  </aside>;
}
