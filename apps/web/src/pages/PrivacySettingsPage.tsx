import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import {
  getSharingPresets,
  setSharingPreset,
  type SharingAudience,
  type SharingPermissionKey,
} from '@myrte/database';
import { Tabs, tabPanel } from '../app/Tabs';
import { useAuth } from '../auth/AuthProvider';
import { visibleAccountState } from '../lib/account-state';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { BlockedPeople } from '../social/BlockedPeople';
import { NameSearchSwitch } from '../social/NameSearchSwitch';
import {
  requireSharingPresets,
  resolvedSharingPermission,
  summarizeSharing,
  type SharingPreset,
} from '../privacy/sharing-preset';

const permissions: Array<{ key: SharingPermissionKey; label: string; description: string }> = [
  {
    key: 'completed_activity',
    label: 'Activité réalisée',
    description: 'Voir qu’une séance a été réalisée.',
  },
  {
    key: 'activity_type',
    label: 'Type d’activité',
    description: 'Voir le type d’activité concerné.',
  },
  {
    key: 'result_status',
    label: 'Résultat de séance',
    description: 'Voir si elle a été réalisée comme prévu, adaptée ou annulée.',
  },
  {
    key: 'planned_activity',
    label: 'Activité prévue',
    description: 'Voir qu’une activité est prévue.',
  },
  {
    key: 'planned_day',
    label: 'Jour prévu',
    description: 'Voir le jour prévu sans nécessairement voir l’heure.',
  },
  {
    key: 'planned_exact_time',
    label: 'Heure prévue',
    description: 'Voir l’horaire exact lorsqu’il existe.',
  },
  {
    key: 'duration_distance',
    label: 'Durée et distance',
    description: 'Voir les valeurs renseignées pour une séance.',
  },
  {
    key: 'moved_cancelled',
    label: 'Déplacement ou annulation',
    description: 'Voir qu’une séance a été déplacée ou annulée.',
  },
  {
    key: 'goal_text',
    label: 'Objectif',
    description: 'Voir votre objectif actuel. Votre pourquoi personnel reste privé.',
  },
  {
    key: 'feeling',
    label: 'Ressenti',
    description: 'Voir le ressenti partagé après une activité.',
  },
  {
    key: 'reasons',
    label: 'Raisons d’écart',
    description: 'Voir les raisons structurées que vous autorisez à partager.',
  },
];

const TABS = [
  { id: 'share', label: 'Ce que je partage' },
  { id: 'rules', label: 'Règles et blocages' },
] as const;

type PrivacyView = {
  userId: string | null;
  presets: SharingPreset[] | null;
  loading: boolean;
  busyKey: string | null;
  error: string | null;
  status: string | null;
};

function initialView(userId: string | null): PrivacyView {
  return {
    userId,
    presets: null,
    loading: true,
    busyKey: null,
    error: null,
    status: null,
  };
}

export function PrivacySettingsPage() {
  const { user, session } = useAuth();
  return (
    <ScopedPrivacySettingsPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function ScopedPrivacySettingsPage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<PrivacyView>(() => initialView(null));
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('share');
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const actionLockRef = useRef(false);
  const authRef = useRef(authSession);
  authRef.current = authSession;

  async function samePrivacySession(owner: string, token: string): Promise<boolean> {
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
  const { presets, loading, busyKey, error, status } = visibleAccountState(
    stored,
    userId,
    initialView(userId),
  );

  function commit(
    owner: string,
    lifecycle: number,
    change: (previous: PrivacyView) => PrivacyView,
  ) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored((previous) =>
      lifecycleRef.current === lifecycle && previous.userId === owner ? change(previous) : previous,
    );
  }

  async function refresh(owner: string, lifecycle: number): Promise<SharingPreset[] | null> {
    const token = authSession?.access_token;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      loading: true,
      error: null,
      status: null,
    }));
    if (!token || !(await samePrivacySession(owner, token))) return null;
    try {
      const result = await getSharingPresets(supabase);
      if (!(await samePrivacySession(owner, token)) || lifecycleRef.current !== lifecycle)
        return null;
      if (result.error) throw result.error;
      const verified = requireSharingPresets(result.data);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        presets: verified,
        loading: false,
        error: null,
      }));
      return verified;
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        presets: null,
        loading: false,
        error: publicErrorMessage(cause, 'privacy'),
      }));
      return null;
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    actionLockRef.current = false;
    setStored(initialView(userId));
    if (userId) void refresh(userId, lifecycle);
    return () => {
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, reload]);

  async function toggle(
    audience: SharingAudience,
    permissionKey: SharingPermissionKey,
    allowed: boolean,
  ) {
    if (!userId || loading || !presets || busyKey || actionLockRef.current) return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const key = `${audience}:${permissionKey}`;
    actionLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busyKey: key,
      status: null,
      error: null,
    }));
    try {
      const token = authSession?.access_token;
      if (!token || !(await samePrivacySession(owner, token))) return;
      const result = await setSharingPreset(supabase, audience, permissionKey, allowed);
      if (lifecycleRef.current !== lifecycle || !(await samePrivacySession(owner, token))) return;
      if (result.error) {
        // A lost response may have been applied by the server; never
        // assume the original value or send a second blind write.
        await refresh(owner, lifecycle);
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            publicErrorMessage(result.error, 'privacy') +
            ' Vérifiez les valeurs actualisées avant un nouvel essai.',
        }));
        return;
      }
      const verified = await refresh(owner, lifecycle);
      if (!verified || lifecycleRef.current !== lifecycle) return;
      if (resolvedSharingPermission(verified, audience, permissionKey) !== allowed) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            'Le serveur ne confirme pas encore la valeur demandée. Vérifiez le réglage avant un nouvel essai.',
        }));
        return;
      }
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        status: 'Réglage enregistré.',
      }));
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error:
          publicErrorMessage(cause, 'privacy') +
          ' Vérifiez les valeurs actualisées avant un nouvel essai.',
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busyKey: null }));
    }
  }

  const labels = permissions.map((p) => ({ key: p.key, label: p.label }));
  const summary = presets && !error ? summarizeSharing(presets, labels) : null;
  const unavailable = loading || !presets || Boolean(error) || busyKey !== null;

  return (
    <section className="ak-page ak-settings" aria-labelledby="privacy-title">
      <h1 id="privacy-title" className="h1">
        Confidentialité et partage
      </h1>
      <Tabs
        name="privacy"
        label="Volets de la confidentialité"
        items={TABS}
        value={tab}
        onChange={setTab}
      />
      {loading && !presets ? <LoadingState label="Chargement de vos réglages de partage…" /> : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <p>
            Les permissions n’ont pas pu être vérifiées. Les cases ci-dessous restent indisponibles
            jusqu’à un chargement réussi.
          </p>
          <button
            type="button"
            className="btn soft"
            disabled={busyKey !== null}
            onClick={() => setReload((previous) => previous + 1)}
          >
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      <div {...tabPanel('privacy', 'share', tab)}>
        <table className="ak-share" aria-busy={busyKey !== null}>
          <caption className="sr">Partage par défaut</caption>
          <thead>
            <tr>
              <th scope="col">Visible par</th>
              <th scope="col">Amis</th>
              <th scope="col">
                Amis <span>proches</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {permissions.map((permission) => (
              <tr key={permission.key}>
                <th scope="row">{permission.label}</th>
                {(['friend', 'close_friend'] as const).map((audience) => (
                  <td key={audience}>
                    <label>
                      <input
                        aria-label={`${permission.label} — ${audience === 'friend' ? 'Amis' : 'Amis proches'}`}
                        type="checkbox"
                        checked={
                          presets
                            ? resolvedSharingPermission(presets, audience, permission.key)
                            : false
                        }
                        disabled={unavailable}
                        onChange={(event) =>
                          void toggle(audience, permission.key, event.target.checked)
                        }
                      />
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {status ? (
        <p role="status" className="ak-saved">
          {status}
        </p>
      ) : null}
      <div {...tabPanel('privacy', 'rules', tab)}>
        <section className="ak-block" aria-labelledby="name-search-title">
          <h2 id="name-search-title" className="h3">
            Recherche par nom
          </h2>
          <NameSearchSwitch />
        </section>
        <BlockedPeople />
        <section className="ak-block" aria-labelledby="rules-title">
          <h2 id="rules-title" className="h3">
            Comment lire ces règles
          </h2>
          <p>Une case vide reste privée. Vous décidez ce que vos proches voient.</p>
          {summary ? (
            <div className="ak-stack" role="note" aria-label="Résumé de ce qui est visible">
              <p>
                <b>Vos amis voient :</b> {summary.friend}.
              </p>
              <p>
                <b>Vos amis proches voient :</b> {summary.closeFriend}.
              </p>
            </div>
          ) : null}
          <p>
            Ce sont vos réglages généraux, hors exceptions individuelles : vous pouvez en définir
            depuis le Cercle ou séance par séance. Aucun changement n’est appliqué avant la
            confirmation du serveur.
          </p>
          <p>
            Une règle « Amis proches » explicite peut être plus restrictive ou plus permissive que
            la règle « Amis ». Sans règle spécifique, les amis proches héritent du réglage « Amis ».
          </p>
        </section>
        <details className="more-details">
          <summary>Ce que montre chaque case</summary>
          <dl className="ak-defs">
            {permissions.map((permission) => (
              <div key={permission.key}>
                <dt>{permission.label}</dt>
                <dd>{permission.description}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </section>
  );
}
