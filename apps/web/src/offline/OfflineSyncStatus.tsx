import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import {
  discardOfflineMutation,
  flushOfflineMutations,
  getAttentionMutations,
  getPendingMutationCount,
  retryFailedMutation,
} from './mutations';
import type { OfflineMutationKind, OfflineMutationStatus } from './drafts';
import { getOfflineRecovery, type OfflineRecovery } from './recovery';
import { canRetryOfflineFailure } from './retry-policy';

type AttentionMutation = {
  id: string;
  kind: OfflineMutationKind;
  status: Extract<OfflineMutationStatus, 'conflict' | 'failed'>;
  recovery: OfflineRecovery;
  canRetry: boolean;
};

export function OfflineSyncStatus() {
  const { user } = useAuth();
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [pending, setPending] = useState(0);
  const [attention, setAttention] = useState<AttentionMutation[]>([]);
  const [syncing, setSyncing] = useState(false);
  const syncingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setPending(0);
      setAttention([]);
      return;
    }
    setPending(await getPendingMutationCount(user.id));
    setAttention((await getAttentionMutations(user.id)).map((item) => ({
      id: item.id,
      kind: item.kind,
      status: item.status as AttentionMutation['status'],
      recovery: getOfflineRecovery(item.kind, item.payload),
      canRetry: item.status === 'failed' && canRetryOfflineFailure(item.lastError),
    })));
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
  if (online && pending === 0 && attention.length === 0) return null;

  return <aside aria-live="polite" aria-label="État de synchronisation">
    {!online ? <p>Hors ligne. Les saisies compatibles sont conservées sur cet appareil pendant 7 jours.</p> : null}
    {pending > 0 ? <p>{pending} saisie{pending > 1 ? 's' : ''} en attente de synchronisation.{online ? ' Synchronisation automatique en cours ou à venir.' : ''}</p> : null}
    {attention.length > 0 ? <div>
      <p role="alert">{attention.length} saisie{attention.length > 1 ? 's demandent' : ' demande'} votre attention.</p>
      {attention.map((item) => <div key={item.id}>
        <p><strong>{item.recovery.label}</strong></p>
        {item.status === 'conflict'
          ? <p>Le serveur contient déjà un état incompatible avec cette saisie locale. Myrte n’a rien écrasé. Rouvrez l’élément pour vérifier l’état actuel avant de retirer la copie locale.</p>
          : <p>Cette saisie n’a pas pu être synchronisée automatiquement.</p>}
        <p><Link to={item.recovery.href}>{item.recovery.actionLabel}</Link></p>
        {item.canRetry ? <button type="button" onClick={async () => {
          await retryFailedMutation(user.id, item.id);
          await sync();
        }}>Réessayer</button> : null}{' '}
        <button type="button" onClick={async () => {
          await discardOfflineMutation(user.id, item.id);
          await refresh();
        }}>Retirer la saisie locale</button>
      </div>)}
    </div> : null}
    {online && pending > 0 ? <button type="button" onClick={() => void sync()} disabled={syncing}>{syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}</button> : null}
  </aside>;
}
