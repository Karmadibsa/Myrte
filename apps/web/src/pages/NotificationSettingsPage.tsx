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
    description: 'Un rappel avant une séance qui a un horaire.',
  },
  {
    key: 'weekly_review_reminder',
    label: 'Bilan hebdomadaire',
    description: 'Un rappel au moment choisi pour votre bilan.',
  },
  {
    key: 'encouragement_received',
    label: 'Encouragements reçus',
    description: 'Un mot, une réaction ou un commentaire. Une fois par jour et par publication.',
  },
  {
    key: 'support_request_received',
    label: 'Demandes d’encouragement',
    description: 'Vos Amis proches peuvent vous demander un soutien.',
  },
  {
    key: 'friendship_action',
    label: 'Demandes d’ami',
    description: 'Une demande attend votre réponse.',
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

  const quietSaved = Boolean(
    preferences?.some((row) => row.quiet_hours_start !== null || row.quiet_hours_end !== null),
  );

  function patchQuiet(
    change: Partial<Pick<NotificationView, 'quietStart' | 'quietEnd' | 'quietEnabled'>>,
  ) {
    if (userId)
      commit(userId, lifecycleRef.current, (previous) => ({
        ...previous,
        ...change,
        quietInputError: null,
      }));
  }

  function saveQuiet(start: string | null, end: string | null) {
    void perform(
      () => setNotificationQuietHours(supabase, start, end),
      start ? 'Plage de silence enregistrée.' : 'Plage de silence désactivée.',
      (rows) => confirmedQuietHours(rows, start, end),
    );
  }

  return (
    <section className="ak-page ak-settings" aria-labelledby="notifications-title">
      <h1 id="notifications-title" className="h1">
        Notifications
      </h1>
      <section className="ak-block" aria-labelledby="system-notifications-title">
        <h2 id="system-notifications-title" className="h3">
          Sur cet appareil
        </h2>
        {pushPermission === 'unsupported' ? (
          <p>Ce navigateur ne prend pas en charge les notifications Push utilisables par Myrte.</p>
        ) : null}
        {pushPermission === 'denied' ? (
          <p>
            Les notifications sont bloquées dans le navigateur. Autorisez Myrte dans ses réglages
            pour les recevoir.
          </p>
        ) : null}
        {browserSubscribed === null && pushPermission !== 'unsupported' ? (
          <p role="status">Vérification de l’abonnement Push du navigateur…</p>
        ) : null}
        {browserSubscribed === false &&
        pushPermission !== 'unsupported' &&
        pushPermission !== 'denied' ? (
          <>
            <button
              type="button"
              className="btn now wide"
              disabled={busy || loading}
              onClick={() => void performPush('enable')}
            >
              Activer les notifications sur cet appareil
            </button>
            <p className="ak-fine">Votre navigateur vous demandera ensuite son accord.</p>
          </>
        ) : null}
        {browserSubscribed === true ? (
          <>
            <button
              type="button"
              className="btn line wide"
              disabled={busy || loading}
              onClick={() => void performPush('disable')}
            >
              Désactiver sur cet appareil
            </button>
            <p className="ak-fine">
              Ce navigateur est abonné. S’il a servi à un autre compte, désactivez puis réactivez.
            </p>
          </>
        ) : null}
      </section>

      {loading && !preferences ? <LoadingState label="Chargement de vos préférences…" /> : null}
      {status ? (
        <p role="status" className="ak-saved">
          {status}
        </p>
      ) : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <button
            type="button"
            className="btn soft"
            disabled={busy}
            onClick={() => setReload((current) => current + 1)}
          >
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      <section className="ak-block" aria-labelledby="categories-title">
        <h2 id="categories-title" className="h3">
          Me prévenir pour
        </h2>
        <ul className="ak-list">
          {categories.map((category) => (
            <li key={category.key}>
              <label className="ak-switch">
                <span>
                  {category.label}
                  <small>{category.description}</small>
                </span>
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
                        rows.some(
                          (row) => row.category === category.key && row.enabled === desired,
                        ),
                    );
                  }}
                />
              </label>
            </li>
          ))}
        </ul>
      </section>

      <form
        className="ak-form ak-quiet-hours"
        onSubmit={(event) => {
          event.preventDefault();
          if (!validQuietHoursWindow(quietStart || null, quietEnd || null)) {
            if (userId)
              commit(userId, lifecycleRef.current, (previous) => ({
                ...previous,
                quietInputError:
                  'Choisissez deux heures valides et différentes pour la plage de silence.',
                status: null,
              }));
            return;
          }
          saveQuiet(quietStart, quietEnd);
        }}
      >
        <label className="ak-switch">
          <span>Utiliser une plage de silence</span>
          <input
            type="checkbox"
            checked={quietEnabled}
            disabled={unavailable}
            aria-describedby="quiet-hint"
            onChange={(event) => {
              const on = event.target.checked;
              patchQuiet({ quietEnabled: on });
              // Couper la plage est un seul geste ; la poser demande deux heures.
              if (!on && quietSaved) saveQuiet(null, null);
            }}
          />
        </label>
        <p className="ak-fine" id="quiet-hint">
          Pendant cette plage, aucune notification non essentielle n’est envoyée.
        </p>
        {quietInconsistent ? (
          <p role="status">
            Vos catégories n’ont pas toutes le même horaire de silence. Enregistrez une plage pour
            l’appliquer à toutes.
          </p>
        ) : null}
        {quietInputError ? <p role="alert">{quietInputError}</p> : null}
        {quietEnabled ? (
          <>
            <div className="ak-pair">
              <div className="ak-field">
                <label htmlFor="quiet-start">Début</label>
                <input
                  id="quiet-start"
                  type="time"
                  value={quietStart}
                  onChange={(event) => patchQuiet({ quietStart: event.target.value })}
                  required
                  disabled={unavailable}
                />
              </div>
              <div className="ak-field">
                <label htmlFor="quiet-end">Fin</label>
                <input
                  id="quiet-end"
                  type="time"
                  value={quietEnd}
                  onChange={(event) => patchQuiet({ quietEnd: event.target.value })}
                  required
                  disabled={unavailable}
                />
              </div>
            </div>
            <button type="submit" className="btn soft" disabled={unavailable}>
              Enregistrer la plage
            </button>
          </>
        ) : null}
      </form>
    </section>
  );
}
