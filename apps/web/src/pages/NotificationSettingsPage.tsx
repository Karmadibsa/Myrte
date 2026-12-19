import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import {
  getNotificationPreferences,
  setNotificationPreference,
  setNotificationQuietHours,
  type NotificationCategory,
} from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { visibleAccountState } from '../lib/account-state';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import {
  confirmedQuietHours,
  requireNotificationPreferences,
  summarizeNotificationQuietHours,
  validQuietHoursWindow,
  type VerifiedNotificationPreference,
} from '../notifications/preferences-read';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import {
  disableBrowserPush,
  enableBrowserPush,
  getBrowserPushSubscription,
  pushSupportState,
} from '../notifications/push';

const categories: Array<{ key: NotificationCategory; label: string; description: string }> = [
  {
    key: 'session_reminder',
    label: 'Séances avec une heure précise',
    description: 'Rappel avant une séance planifiée avec un horaire.',
  },
  {
    key: 'weekly_review_reminder',
    label: 'Bilan hebdomadaire',
    description: 'Rappel autour du moment choisi pour votre bilan.',
  },
  {
    key: 'encouragement_received',
    label: 'Encouragements reçus',
    description: 'Lorsqu’un ami vous envoie Bravo, Courage ou Bien joué.',
  },
  {
    key: 'support_request_received',
    label: 'Demandes d’encouragement',
    description: 'Autorise vos Amis proches à vous adresser une demande volontaire de soutien.',
  },
  {
    key: 'friendship_action',
    label: 'Demandes d’ami',
    description: 'Actions qui nécessitent votre réponse.',
  },
];

type Preference = VerifiedNotificationPreference;

type NotificationView = {
  userId: string | null;
  preferences: Preference[] | null;
  quietStart: string;
  quietEnd: string;
  quietEnabled: boolean;
  quietInconsistent: boolean;
  quietInputError: string | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
  browserSubscribed: boolean | null;
  pushPermission: 'unsupported' | NotificationPermission;
};

function initialView(userId: string | null): NotificationView {
  return {
    userId,
    preferences: null,
    quietStart: '22:00',
    quietEnd: '08:00',
    quietEnabled: false,
    quietInconsistent: false,
    quietInputError: null,
    loading: true,
    busy: false,
    error: null,
    status: null,
    browserSubscribed: null,
    pushPermission: pushSupportState(),
  };
}

export function NotificationSettingsPage() {
  const { user, session } = useAuth();
  return (
    <ScopedNotificationSettingsPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function ScopedNotificationSettingsPage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<NotificationView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const writeLockRef = useRef(false);
  const authRef = useRef(authSession);
  authRef.current = authSession;

  async function sameNotificationSession(owner: string, token: string): Promise<boolean> {
    if (!owner || !token || userId !== owner || authRef.current?.access_token !== token)
      return false;
    try {
      const { data, error } = await supabase.auth.getSession();
      return (
        !error &&
        userId === owner &&
        authRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }
  const state = visibleAccountState(stored, userId, initialView(userId));
  const {
    preferences,
    quietStart,
    quietEnd,
    quietEnabled,
    loading,
    busy,
    error,
    status,
    browserSubscribed,
    pushPermission,
    quietInconsistent,
    quietInputError,
  } = state;

  function commit(
    owner: string,
    lifecycle: number,
    change: (previous: NotificationView) => NotificationView,
  ) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored((previous) =>
      lifecycleRef.current === lifecycle && previous.userId === owner ? change(previous) : previous,
    );
  }

  async function refresh(owner: string, lifecycle: number): Promise<Preference[] | null> {
    const token = authSession?.access_token;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));
    if (!token || !(await sameNotificationSession(owner, token))) return null;
    try {
      const result = await getNotificationPreferences(supabase);
      if (!(await sameNotificationSession(owner, token)) || lifecycleRef.current !== lifecycle)
        return null;
      if (result.error) throw result.error;
      const rows = requireNotificationPreferences(result.data);
      const quiet = summarizeNotificationQuietHours(rows);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        loading: false,
        preferences: rows,
        error: null,
        quietEnabled: quiet.enabled,
        quietInconsistent: quiet.inconsistent,
        quietInputError: null,
        quietStart: quiet.start ?? '22:00',
        quietEnd: quiet.end ?? '08:00',
      }));
      return rows;
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        loading: false,
        preferences: null,
        error: publicErrorMessage(cause, 'notifications'),
      }));
      return null;
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    writeLockRef.current = false;
    setStored(initialView(userId));
    if (!userId)
      return () => {
        if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
      };

    void refresh(userId, lifecycle);
    void getBrowserPushSubscription().then(
      (subscription) =>
        commit(userId, lifecycle, (previous) => ({
          ...previous,
          browserSubscribed: Boolean(subscription),
          pushPermission: pushSupportState(),
        })),
      (cause) =>
        commit(userId, lifecycle, (previous) => ({
          ...previous,
          browserSubscribed: null,
          error: publicErrorMessage(cause, 'notifications'),
        })),
    );
    return () => {
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, reload]);

  async function perform(
    operation: () => Promise<{ error: { message: string } | null }>,
    confirmation: string,
    verify: (rows: readonly Preference[]) => boolean,
  ) {
    if (!userId || loading || !preferences || busy || writeLockRef.current) return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    writeLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      error: null,
      status: null,
    }));
    try {
      const token = authSession?.access_token;
      if (!token || !(await sameNotificationSession(owner, token))) return;
      const result = await operation();
      if (lifecycleRef.current !== lifecycle || !(await sameNotificationSession(owner, token)))
        return;
      // A transport error is not proof that the setting was rejected:
      // fetch the actual projection before allowing the next action.
      const verified = await refresh(owner, lifecycle);
      if (!verified || lifecycleRef.current !== lifecycle) return;
      const confirmed = !result.error && verify(verified);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error: result.error
          ? publicErrorMessage(result.error, 'notifications') +
            ' Vérifiez les réglages actualisés avant de réessayer.'
          : confirmed
            ? null
            : 'Le serveur ne confirme pas encore la valeur demandée. Vérifiez les réglages avant une nouvelle action.',
        status: confirmed ? confirmation : null,
      }));
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error:
          publicErrorMessage(cause, 'notifications') +
          ' Vérifiez les réglages actualisés avant de réessayer.',
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) writeLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  async function performPush(action: 'enable' | 'disable') {
    if (!userId || loading || busy || writeLockRef.current) return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const token = authSession?.access_token;
    if (!token) return;
    writeLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      error: null,
      status: null,
    }));
    try {
      if (!(await sameNotificationSession(owner, token))) return;
      if (action === 'enable') {
        const result = await enableBrowserPush(
          import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '',
          owner,
          token,
        );
        if (!(await sameNotificationSession(owner, token))) return;
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          browserSubscribed: Boolean(result.subscription),
          pushPermission: pushSupportState(),
          status:
            result.permission === 'granted'
              ? 'Notifications système activées sur cet appareil.'
              : 'La permission système n’a pas été accordée. Myrte reste utilisable normalement.',
        }));
      } else {
        await disableBrowserPush(owner, token);
        if (!(await sameNotificationSession(owner, token))) return;
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          browserSubscribed: false,
          pushPermission: pushSupportState(),
          status: 'Notifications système désactivées sur cet appareil.',
        }));
      }
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error: publicErrorMessage(cause, 'notifications'),
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) writeLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  const enabled = new Map(
    (preferences ?? []).map((preference) => [preference.category, preference.enabled]),
  );
  const unavailable = loading || !preferences || Boolean(error) || busy;

  return (
    <section aria-labelledby="notifications-title">
      <h1 id="notifications-title">Notifications</h1>
      <p>
        La permission système du navigateur n’est jamais demandée automatiquement au chargement.
      </p>
      <section aria-labelledby="system-notifications-title">
        <h2 id="system-notifications-title">Notifications sur cet appareil</h2>
        {pushPermission === 'unsupported' ? (
          <p>Ce navigateur ne prend pas en charge les notifications Push utilisables par Myrte.</p>
        ) : null}
        {pushPermission === 'denied' ? (
          <p>
            Les notifications sont bloquées dans le navigateur. Myrte ne redemandera pas
            automatiquement la permission.
          </p>
        ) : null}
        {browserSubscribed === null && pushPermission !== 'unsupported' ? (
          <p role="status">Vérification de l’abonnement Push du navigateur…</p>
        ) : null}
        {browserSubscribed === false &&
        pushPermission !== 'unsupported' &&
        pushPermission !== 'denied' ? (
          <>
            <p>L’activation ci-dessous demande la permission uniquement après votre action.</p>
            <button
              type="button"
              disabled={busy || loading}
              onClick={() => void performPush('enable')}
            >
              Activer les notifications sur cet appareil
            </button>
          </>
        ) : null}
        {browserSubscribed === true ? (
          <>
            <p>
              Un abonnement Push existe sur ce navigateur. Cela ne confirme pas à lui seul son
              rattachement au compte actuellement connecté.
            </p>
            <button
              type="button"
              disabled={busy || loading}
              onClick={() => void performPush('disable')}
            >
              Désactiver sur cet appareil
            </button>
          </>
        ) : null}
      </section>

      {loading ? <LoadingState label="Chargement de vos préférences…" /> : null}
      {status ? <p role="status">{status}</p> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" disabled={busy} onClick={() => setReload((current) => current + 1)}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      <h2>Catégories</h2>
      <ul>
        {categories.map((category) => (
          <li key={category.key}>
            <label>
              <input
                type="checkbox"
                checked={enabled.get(category.key) ?? false}
                disabled={unavailable}
                onChange={(event) => {
                  // Capture the intended value synchronously, before any async reread.
                  const desired = event.target.checked;
                  const current = preferences?.find(
                    (preference) => preference.category === category.key,
                  );
                  void perform(
                    () =>
                      setNotificationPreference(
                        supabase,
                        category.key,
                        desired,
                        current?.quiet_hours_start ?? null,
                        current?.quiet_hours_end ?? null,
                      ),
                    'Préférence enregistrée.',
                    (rows) =>
                      rows.some((row) => row.category === category.key && row.enabled === desired),
                  );
                }}
              />{' '}
              <strong>{category.label}</strong>
            </label>
            <p>{category.description}</p>
          </li>
        ))}
      </ul>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const expectedStart = quietEnabled ? quietStart || null : null;
          const expectedEnd = quietEnabled ? quietEnd || null : null;
          if (!validQuietHoursWindow(expectedStart, expectedEnd)) {
            if (userId)
              commit(userId, lifecycleRef.current, (previous) => ({
                ...previous,
                quietInputError:
                  'Choisissez deux heures valides et différentes pour la plage de silence.',
                status: null,
              }));
            return;
          }
          if (userId)
            commit(userId, lifecycleRef.current, (previous) => ({
              ...previous,
              quietInputError: null,
            }));
          void perform(
            () => setNotificationQuietHours(supabase, expectedStart, expectedEnd),
            quietEnabled ? 'Plage de silence enregistrée.' : 'Plage de silence désactivée.',
            (rows) => confirmedQuietHours(rows, expectedStart, expectedEnd),
          );
        }}
      >
        <h2>Plage de silence</h2>
        <p>Pendant cette plage, aucune notification non essentielle n’est envoyée.</p>
        {quietInconsistent ? (
          <p role="status">
            Les plages de silence enregistrées ne sont pas identiques pour toutes les catégories.
            Les heures affichées ne sont donc pas encore un réglage global confirmé. Enregistrez la
            plage souhaitée ci-dessous pour appliquer le même horaire à toutes les catégories.
          </p>
        ) : null}
        {quietInputError ? <p role="alert">{quietInputError}</p> : null}
        <p>
          <label>
            <input
              type="checkbox"
              checked={quietEnabled}
              disabled={unavailable}
              onChange={(event) => {
                if (userId)
                  commit(userId, lifecycleRef.current, (previous) => ({
                    ...previous,
                    quietEnabled: event.target.checked,
                    quietInputError: null,
                  }));
              }}
            />{' '}
            Utiliser une plage de silence
          </label>
        </p>
        <label>
          Début{' '}
          <input
            type="time"
            value={quietStart}
            onChange={(event) => {
              if (userId)
                commit(userId, lifecycleRef.current, (previous) => ({
                  ...previous,
                  quietStart: event.target.value,
                  quietInputError: null,
                }));
            }}
            required={quietEnabled}
            disabled={unavailable || !quietEnabled}
          />
        </label>{' '}
        <label>
          Fin{' '}
          <input
            type="time"
            value={quietEnd}
            onChange={(event) => {
              if (userId)
                commit(userId, lifecycleRef.current, (previous) => ({
                  ...previous,
                  quietEnd: event.target.value,
                  quietInputError: null,
                }));
            }}
            required={quietEnabled}
            disabled={unavailable || !quietEnabled}
          />
        </label>{' '}
        <button type="submit" disabled={unavailable}>
          {quietEnabled ? 'Enregistrer la plage' : 'Désactiver la plage'}
        </button>
      </form>
    </section>
  );
}
