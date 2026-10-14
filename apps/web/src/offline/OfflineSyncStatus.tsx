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
  const userId = user?.id ?? null;
  const visibleUserRef = useRef(userId);
  visibleUserRef.current = userId;

  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  // Keep async results scoped to the account they were requested for.
  // An account switch must never momentarily display another user's entries.
  const [queueState, setQueueState] = useState<{
    userId: string | null;
    pending: number;
    attention: AttentionMutation[];
  }>({ userId: null, pending: 0, attention: [] });
  const [syncingFor, setSyncingFor] = useState<string | null>(null);
  const [syncErrorFor, setSyncErrorFor] = useState<string | null>(null);
  const runningUsersRef = useRef(new Set<string>());

  const visible = queueState.userId === userId
    ? queueState : { userId, pending: 0, attention: [] as AttentionMutation[] };
  const { pending, attention } = visible;
  const syncing = syncingFor === userId;
  const syncError = syncErrorFor === userId;

  const refresh = useCallback(async () => {
    if (!userId) {
      if (visibleUserRef.current === null) {
        setQueueState({ userId: null, pending: 0, attention: [] });
      }
      return;
    }

    try {
      const [nextPending, nextAttention] = await Promise.all([
        getPendingMutationCount(userId),
        getAttentionMutations(userId),
      ]);
      if (visibleUserRef.current !== userId) return;

      setQueueState({
        userId,
        pending: nextPending,
        attention: nextAttention.map((item) => ({
          id: item.id,
          kind: item.kind,
          status: item.status as AttentionMutation['status'],
          recovery: getOfflineRecovery(item.kind, item.payload),
          canRetry: item.status === 'failed' && canRetryOfflineFailure(item.lastError),
        })),
      });
    } catch {
      if (visibleUserRef.current === userId) setSyncErrorFor(userId);
    }
  }, [userId]);

  const sync = useCallback(async () => {
    if (!userId || !navigator.onLine || runningUsersRef.current.has(userId)) return;
    runningUsersRef.current.add(userId);
    if (visibleUserRef.current === userId) {
      setSyncingFor(userId);
      setSyncErrorFor(null);
    }
    try {
      await flushOfflineMutations(supabase, userId);
      if (visibleUserRef.current === userId) await refresh();
    } catch {
      if (visibleUserRef.current === userId) setSyncErrorFor(userId);
    } finally {
      runningUsersRef.current.delete(userId);
      if (visibleUserRef.current === userId) setSyncingFor(null);
    }
  }, [refresh, userId]);

  useEffect(() => {
    void refresh();
    if (userId && navigator.onLine) void sync();
  }, [refresh, sync, userId]);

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

  if (!userId) return null;
  if (online && pending === 0 && attention.length === 0 && !syncError) return null;

  return <aside aria-live="polite" aria-label="État de synchronisation">
    {syncError ? <p role="alert">Impossible de vérifier les saisies locales pour le moment. Réessayez la synchronisation.</p> : null}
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
    {online && (pending > 0 || syncError) ? <button type="button" onClick={() => void sync()} disabled={syncing}>{syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}</button> : null}
  </aside>;
}
