import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { discardOfflineMutation, flushOfflineMutations, retryFailedMutation } from './mutations';
import type { OfflineMutationKind, OfflineMutationStatus } from './drafts';
import { getLocalQueueSnapshot } from './local-data-risk';
import { LOCAL_QUEUE_CHANGED_EVENT } from './queue-events';
import { getOfflineRecovery, type OfflineRecovery } from './recovery';
import { canRetryOfflineFailure } from './retry-policy';
import { verifyUnconfirmedOfflineMutation } from './verify-unconfirmed';
import type { QueueActionSnapshot } from './queue-action-guard';
import { hasVisibleSessionFlag, visibleSessionView } from '../lib/session-scoped-view';

type ScopedFlag = { userId: string; authSession: object };

type AttentionMutation = {
  id: string;
  kind: OfflineMutationKind;
  status: Extract<OfflineMutationStatus, 'conflict' | 'failed'>;
  recovery: OfflineRecovery;
  canRetry: boolean;
  confirmationMissing: boolean;
  payloadUnreadable: boolean;
  revision: string;
  actionSnapshot: QueueActionSnapshot;
};

export function OfflineSyncStatus() {
  const { user, session } = useAuth();
  const userId = user?.id ?? null;
  const visibleUserRef = useRef(userId);
  const visibleSessionRef = useRef(session);
  visibleUserRef.current = userId;
  visibleSessionRef.current = session;

  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  // Keep async results scoped to the account they were requested for.
  // An account switch must never momentarily display another user's entries.
  const [queueState, setQueueState] = useState<{
    userId: string | null;
    authSession: object | null;
    pending: number;
    attention: AttentionMutation[];
    expiringSoon: number;
    expiringDraftCount: number;
  }>({
    userId: null,
    authSession: null,
    pending: 0,
    attention: [],
    expiringSoon: 0,
    expiringDraftCount: 0,
  });
  const [syncingFor, setSyncingFor] = useState<ScopedFlag | null>(null);
  const [syncErrorFor, setSyncErrorFor] = useState<ScopedFlag | null>(null);
  const [localReadErrorFor, setLocalReadErrorFor] = useState<ScopedFlag | null>(null);
  const [localActionErrorFor, setLocalActionErrorFor] = useState<ScopedFlag | null>(null);
  const [staleActionFor, setStaleActionFor] = useState<{
    userId: string;
    authSession: object;
    mutationId: string;
  } | null>(null);
  const [serverVerification, setServerVerification] = useState<{
    userId: string;
    authSession: object;
    mutationId: string;
    revision: string;
    status: 'checking' | 'confirmed' | 'not_confirmed' | 'unavailable';
  } | null>(null);
  const runningUsersRef = useRef(new Set<string>());
  const [syncCycle, setSyncCycle] = useState(0);
  const verificationVersionRef = useRef(0);
  const refreshVersionRef = useRef(0);

  useEffect(() => {
    // A response started for another account cannot update this account's UI.
    verificationVersionRef.current += 1;
    setServerVerification(null);
    setStaleActionFor(null);
    // Any previous spinner or error refers to a different auth context,
    // even when a refreshed token belongs to the same account.
    setSyncingFor(null);
    setSyncErrorFor(null);
    setLocalReadErrorFor(null);
    setLocalActionErrorFor(null);
  }, [userId, session]);

  const visible = visibleSessionView(queueState, userId, session, {
    userId,
    authSession: session,
    pending: 0,
    attention: [] as AttentionMutation[],
    expiringSoon: 0,
    expiringDraftCount: 0,
  });
  const { pending, attention, expiringSoon, expiringDraftCount } = visible;
  const syncing = hasVisibleSessionFlag(syncingFor, userId, session);
  const syncError = hasVisibleSessionFlag(syncErrorFor, userId, session);
  const localReadError = hasVisibleSessionFlag(localReadErrorFor, userId, session);
  const localActionError = hasVisibleSessionFlag(localActionErrorFor, userId, session);

  const refresh = useCallback(async () => {
    const version = ++refreshVersionRef.current;
    const scopedSession = session;
    if (!userId || !scopedSession) {
      if (visibleUserRef.current === null) {
        setQueueState({
          userId: null,
          authSession: null,
          pending: 0,
          attention: [],
          expiringSoon: 0,
          expiringDraftCount: 0,
        });
      }
      return;
    }

    try {
      // Read warnings, pending count and actionable entries from one queue
      // snapshot, so simultaneous changes cannot mix different revisions.
      const snapshot = await getLocalQueueSnapshot(userId);
      if (
        visibleUserRef.current !== userId ||
        visibleSessionRef.current !== scopedSession ||
        version !== refreshVersionRef.current
      )
        return;

      setLocalReadErrorFor(null);
      setQueueState({
        userId,
        authSession: scopedSession,
        pending: snapshot.unsyncedCount - snapshot.conflictCount,
        expiringSoon: snapshot.expiringSoonCount,
        expiringDraftCount: snapshot.expiringDraftCount,
        attention: snapshot.attention.map((item) => ({
          id: item.id,
          kind: item.kind,
          status: item.status as AttentionMutation['status'],
          recovery: getOfflineRecovery(item.kind, item.payload),
          canRetry:
            item.status === 'failed' &&
            item.claimToken === undefined &&
            canRetryOfflineFailure(
              item.lastError,
              item.dispatchAttempted,
              item.uncertainServerOutcome,
            ),
          confirmationMissing: item.status === 'failed' && item.lastError === 'rpc_unconfirmed',
          payloadUnreadable:
            item.status === 'failed' && item.lastError === 'invalid_offline_payload',
          // A later queue revision cannot inherit the visible result of an
          // earlier asynchronous server check, even with equal timestamps.
          revision:
            item.actionRevision ??
            [item.createdAt, item.updatedAt, item.attemptCount, item.lastError ?? ''].join(':'),
          actionSnapshot: {
            kind: item.kind,
            status: item.status,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            attemptCount: item.attemptCount,
            lastError: item.lastError,
            actionRevision: item.actionRevision,
          },
        })),
      });
    } catch {
      if (
        visibleUserRef.current === userId &&
        visibleSessionRef.current === scopedSession &&
        version === refreshVersionRef.current
      ) {
        // An unreadable queue is NOT an actionable snapshot. Fail closed:
        // clear previous retry/discard controls rather than trusting stale rows.
        setQueueState({
          userId,
          authSession: scopedSession,
          pending: 0,
          attention: [],
          expiringSoon: 0,
          expiringDraftCount: 0,
        });
        setLocalReadErrorFor({ userId, authSession: scopedSession });
      }
    }
  }, [userId, session]);

  const sync = useCallback(async () => {
    if (
      !userId ||
      !session ||
      !navigator.onLine ||
      runningUsersRef.current.has(userId) ||
      visibleUserRef.current !== userId ||
      visibleSessionRef.current !== session
    )
      return;
    runningUsersRef.current.add(userId);
    if (visibleUserRef.current === userId) {
      setSyncingFor({ userId, authSession: session });
      setSyncErrorFor(null);
    }
    try {
      await flushOfflineMutations(supabase, userId);
      if (visibleUserRef.current === userId && visibleSessionRef.current === session)
        await refresh();
    } catch {
      if (visibleUserRef.current === userId && visibleSessionRef.current === session) {
        setSyncErrorFor({ userId, authSession: session });
      }
    } finally {
      runningUsersRef.current.delete(userId);
      if (visibleUserRef.current === userId) {
        setSyncingFor((current) =>
          hasVisibleSessionFlag(current, userId, session) ? null : current,
        );
        // A fresh JWT for the SAME account may have attempted to sync while
        // the old run still owned the lock. Recheck once it has finished.
        // The queue's uncertainty flags still prohibit unsafe replay.
        if (visibleSessionRef.current !== session) {
          setSyncCycle((value) => value + 1);
        }
      }
    }
  }, [refresh, userId, session]);

  useEffect(() => {
    void refresh();
    if (userId && navigator.onLine) void sync();
  }, [refresh, sync, userId, syncCycle]);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      void sync();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [sync]);

  useEffect(() => {
    const onLocalChange = () => {
      // A queued request may be the deliberate rescue of an uncertain
      // server response. Refresh the status but do not replay it immediately:
      // reconnect and manual synchronization have their own triggers.
      void refresh();
    };
    window.addEventListener(LOCAL_QUEUE_CHANGED_EVENT, onLocalChange);
    return () => window.removeEventListener(LOCAL_QUEUE_CHANGED_EVENT, onLocalChange);
  }, [refresh, sync]);

  useEffect(() => {
    // The warning clock advances even when no React state changes occur.
    // Recheck on return to the tab, without background timers or telemetry.
    const onFocus = () => {
      void refresh();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  if (!userId) return null;
  if (
    online &&
    pending === 0 &&
    attention.length === 0 &&
    expiringSoon === 0 &&
    expiringDraftCount === 0 &&
    !syncError &&
    !localReadError &&
    !localActionError
  )
    return null;

  return (
    <aside aria-live="polite" aria-label="État de synchronisation">
      {localReadError ? (
        <p role="alert">
          Impossible de vérifier les saisies conservées sur cet appareil. Les anciennes actions ont
          été masquées pour éviter de modifier une copie périmée. Réessayez la lecture, sans nouvel
          envoi.
        </p>
      ) : null}
      {localActionError ? (
        <p role="alert">
          L’action demandée sur cette saisie locale a échoué. Rien n’a été confirmé comme modifié.
          Vérifiez la saisie avant de réessayer.
        </p>
      ) : null}
      {syncError ? (
        <p role="alert">
          La synchronisation avec le serveur a échoué. Les saisies locales sont conservées.
          Réessayez lorsque la connexion fonctionne.
        </p>
      ) : null}
      {!online ? (
        <p>
          Hors ligne. Les saisies compatibles restent sur cet appareil au maximum 7 jours, puis
          peuvent être supprimées même sans synchronisation.
        </p>
      ) : null}
      {expiringDraftCount > 0 ? (
        <p role="alert">
          Attention : {expiringDraftCount} brouillon{expiringDraftCount > 1 ? 's' : ''} personnel
          {expiringDraftCount > 1 ? 's' : ''} arrive{expiringDraftCount > 1 ? 'nt' : ''} à
          expiration dans les 24 heures.{' '}
          <Link to="/parametres/donnees">Télécharger une copie locale</Link> avant son effacement.
        </p>
      ) : null}
      {expiringSoon > 0 ? (
        <p role="alert">
          Attention : {expiringSoon} saisie{expiringSoon > 1 ? 's' : ''} non synchronisée
          {expiringSoon > 1 ? 's' : ''} arrive{expiringSoon > 1 ? 'nt' : ''} à expiration dans les
          24 heures. <Link to="/parametres/donnees">Télécharger une copie locale</Link> avant son
          effacement.
        </p>
      ) : null}
      {pending > 0 ? (
        <p>
          {pending} saisie{pending > 1 ? 's' : ''} en attente de synchronisation.
          {online ? ' Synchronisation automatique en cours ou à venir.' : ''}
        </p>
      ) : null}
      {attention.length > 0 ? (
        <div>
          <p role="alert">
            {attention.length} saisie{attention.length > 1 ? 's demandent' : ' demande'} votre
            attention.
          </p>
          {attention.map((item) => (
            <div key={item.id}>
              {staleActionFor?.userId === userId &&
              staleActionFor.authSession === session &&
              staleActionFor.mutationId === item.id ? (
                <div>
                  <p role="alert">
                    Cette saisie a changé dans un autre onglet. Aucun réessai ni retrait n’a été
                    effectué.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStaleActionFor(null);
                      void refresh();
                    }}
                  >
                    Actualiser la saisie avant une nouvelle action
                  </button>
                </div>
              ) : null}
              <p>
                <strong>{item.recovery.label}</strong>
              </p>
              {item.status === 'conflict' ? (
                <p>
                  Le serveur contient déjà un état incompatible avec cette saisie locale. Myrte n’a
                  rien écrasé. Rouvrez l’élément pour vérifier l’état actuel avant de retirer la
                  copie locale.
                </p>
              ) : item.confirmationMissing ? (
                <p>
                  Myrte n’a pas pu confirmer que cette saisie a été enregistrée. La réponse a pu
                  être perdue ou l’application fermée pendant l’envoi. La copie locale est
                  conservée. Vérifiez l’élément sur le serveur avant tout retrait ; aucun nouvel
                  envoi automatique n’est effectué.
                </p>
              ) : item.payloadUnreadable ? (
                <p>
                  Cette ancienne saisie locale ne peut pas être relue de manière fiable. Aucun
                  nouvel envoi n’a été déclenché. Conservez ou exportez sa copie locale avant
                  d’envisager un retrait.
                </p>
              ) : (
                <p>Cette saisie n’a pas pu être synchronisée automatiquement.</p>
              )}
              <p>
                <Link to={item.recovery.href}>{item.recovery.actionLabel}</Link>
              </p>
              {item.confirmationMissing ? (
                <div>
                  <button
                    type="button"
                    disabled={
                      !online ||
                      syncing ||
                      (serverVerification?.userId === userId &&
                        serverVerification.authSession === session &&
                        serverVerification.mutationId === item.id &&
                        serverVerification.status === 'checking')
                    }
                    onClick={async () => {
                      if (
                        !userId ||
                        !session ||
                        visibleUserRef.current !== userId ||
                        visibleSessionRef.current !== session
                      )
                        return;
                      const account = userId;
                      const scopedSession = session;
                      const verificationVersion = ++verificationVersionRef.current;
                      setServerVerification({
                        userId: account,
                        authSession: scopedSession,
                        mutationId: item.id,
                        revision: item.revision,
                        status: 'checking',
                      });
                      try {
                        const outcome = await verifyUnconfirmedOfflineMutation(
                          supabase,
                          account,
                          item.id,
                        );
                        if (
                          visibleUserRef.current !== account ||
                          visibleSessionRef.current !== scopedSession ||
                          verificationVersion !== verificationVersionRef.current
                        )
                          return;
                        setServerVerification({
                          userId: account,
                          authSession: scopedSession,
                          mutationId: item.id,
                          revision: item.revision,
                          status:
                            outcome === 'confirmed'
                              ? 'confirmed'
                              : outcome === 'not_confirmed'
                                ? 'not_confirmed'
                                : 'unavailable',
                        });
                      } catch {
                        if (
                          visibleUserRef.current === account &&
                          visibleSessionRef.current === scopedSession &&
                          verificationVersion === verificationVersionRef.current
                        ) {
                          setServerVerification({
                            userId: account,
                            authSession: scopedSession,
                            mutationId: item.id,
                            revision: item.revision,
                            status: 'unavailable',
                          });
                        }
                      }
                    }}
                  >
                    Vérifier cet enregistrement sur le serveur
                  </button>
                  {serverVerification?.userId === userId &&
                  serverVerification.authSession === session &&
                  serverVerification.mutationId === item.id &&
                  serverVerification.revision === item.revision ? (
                    <p role="status">
                      {serverVerification.status === 'checking'
                        ? 'Vérification de l’enregistrement en cours…'
                        : serverVerification.status === 'confirmed'
                          ? 'La même tentative est présente sur le serveur. Vous pouvez conserver la copie locale ou choisir de la retirer après confirmation. Aucune donnée n’a été renvoyée.'
                          : serverVerification.status === 'not_confirmed'
                            ? 'La même tentative n’a pas pu être confirmée sur le serveur. Cela ne prouve pas qu’elle n’a jamais été enregistrée. Conservez la copie locale et vérifiez les détails avant toute suppression.'
                            : 'La vérification est indisponible ou la session a changé. La copie locale reste conservée.'}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {item.canRetry ? (
                <button
                  type="button"
                  onClick={async () => {
                    const scopedSession = session;
                    if (
                      !scopedSession ||
                      visibleUserRef.current !== userId ||
                      visibleSessionRef.current !== scopedSession
                    )
                      return;
                    try {
                      // A local retry reactivates a write intent. Do not change it
                      // under a previously used same-user credential.
                      const { data: auth, error: authError } = await supabase.auth.getSession();
                      if (
                        authError ||
                        auth.session?.user.id !== userId ||
                        auth.session.access_token !== scopedSession.access_token ||
                        visibleSessionRef.current !== scopedSession
                      )
                        return;
                      const retried = await retryFailedMutation(
                        supabase,
                        { ownerId: userId, accessToken: scopedSession.access_token },
                        item.id,
                        item.actionSnapshot,
                      );
                      if (
                        visibleUserRef.current !== userId ||
                        visibleSessionRef.current !== scopedSession
                      )
                        return;
                      if (!retried) {
                        setStaleActionFor({
                          userId,
                          authSession: scopedSession,
                          mutationId: item.id,
                        });
                        setLocalActionErrorFor(null);
                        await refresh();
                        return;
                      }
                      setStaleActionFor(null);
                      setLocalActionErrorFor(null);
                      await sync();
                    } catch {
                      if (
                        visibleUserRef.current === userId &&
                        visibleSessionRef.current === scopedSession
                      ) {
                        setLocalActionErrorFor({ userId, authSession: scopedSession });
                      }
                    }
                  }}
                >
                  Réessayer
                </button>
              ) : null}{' '}
              <button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  const scopedSession = session;
                  if (
                    !scopedSession ||
                    visibleUserRef.current !== userId ||
                    visibleSessionRef.current !== scopedSession
                  )
                    return;
                  const accepted = window.confirm(
                    'Retirer définitivement cette saisie de cet appareil ? ' +
                      'Elle ne pourra pas être récupérée dans Myrte. ' +
                      'Une opération déjà reçue par le serveur ne sera pas annulée. ' +
                      'Vous pouvez d’abord télécharger vos saisies locales dans Mes données.',
                  );
                  if (
                    !accepted ||
                    visibleUserRef.current !== userId ||
                    visibleSessionRef.current !== scopedSession
                  )
                    return;
                  try {
                    const { data: auth, error: authError } = await supabase.auth.getSession();
                    if (
                      authError ||
                      auth.session?.user.id !== userId ||
                      auth.session.access_token !== scopedSession.access_token ||
                      visibleSessionRef.current !== scopedSession
                    )
                      return;
                    const removed = await discardOfflineMutation(
                      supabase,
                      { ownerId: userId, accessToken: scopedSession.access_token },
                      item.id,
                      item.actionSnapshot,
                    );
                    if (
                      visibleUserRef.current !== userId ||
                      visibleSessionRef.current !== scopedSession
                    )
                      return;
                    if (!removed) {
                      setStaleActionFor({
                        userId,
                        authSession: scopedSession,
                        mutationId: item.id,
                      });
                    } else {
                      setStaleActionFor(null);
                    }
                    setLocalActionErrorFor(null);
                  } catch {
                    if (
                      visibleUserRef.current === userId &&
                      visibleSessionRef.current === scopedSession
                    ) {
                      setLocalActionErrorFor({ userId, authSession: scopedSession });
                    }
                  }
                  verificationVersionRef.current += 1;
                  setServerVerification((current) =>
                    current?.userId === userId && current.mutationId === item.id ? null : current,
                  );
                  await refresh();
                }}
              >
                Retirer la saisie locale
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {localReadError ? (
        <button type="button" onClick={() => void refresh()}>
          Actualiser les saisies locales
        </button>
      ) : null}
      {online && (pending > 0 || syncError) ? (
        <button type="button" onClick={() => void sync()} disabled={syncing}>
          {syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}
        </button>
      ) : null}
    </aside>
  );
}
