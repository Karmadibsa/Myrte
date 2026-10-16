import { useEffect, useRef, useState } from 'react';
import { getSharingPresets, setSharingPreset, type SharingAudience, type SharingPermissionKey } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { visibleAccountState } from '../lib/account-state';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { resolvedSharingPermission, type SharingPreset } from '../privacy/sharing-preset';

const permissions: Array<{ key: SharingPermissionKey; label: string; description: string }> = [
  { key: 'completed_activity', label: 'Activité réalisée', description: 'Voir qu’une séance a été réalisée.' },
  { key: 'activity_type', label: 'Type d’activité', description: 'Voir le type d’activité concerné.' },
  { key: 'result_status', label: 'Résultat de séance', description: 'Voir si elle a été réalisée comme prévu, adaptée ou annulée.' },
  { key: 'planned_activity', label: 'Activité prévue', description: 'Voir qu’une activité est prévue.' },
  { key: 'planned_day', label: 'Jour prévu', description: 'Voir le jour prévu sans nécessairement voir l’heure.' },
  { key: 'planned_exact_time', label: 'Heure prévue', description: 'Voir l’horaire exact lorsqu’il existe.' },
  { key: 'duration_distance', label: 'Durée et distance', description: 'Voir les valeurs renseignées pour une séance.' },
  { key: 'moved_cancelled', label: 'Déplacement ou annulation', description: 'Voir qu’une séance a été déplacée ou annulée.' },
  { key: 'goal_text', label: 'Objectif', description: 'Voir votre objectif actuel. Votre pourquoi personnel reste privé.' },
  { key: 'feeling', label: 'Ressenti', description: 'Voir le ressenti partagé après une activité.' },
  { key: 'reasons', label: 'Raisons d’écart', description: 'Voir les raisons structurées que vous autorisez à partager.' },
];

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
    userId, presets: null, loading: true, busyKey: null, error: null, status: null,
  };
}

export function PrivacySettingsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<PrivacyView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const actionLockRef = useRef(false);
  const { presets, loading, busyKey, error, status } =
    visibleAccountState(stored, userId, initialView(userId));

  function commit(owner: string, lifecycle: number, change: (previous: PrivacyView) => PrivacyView) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored(previous => lifecycleRef.current === lifecycle && previous.userId === owner
      ? change(previous) : previous);
  }

  async function refresh(owner: string, lifecycle: number) {
    commit(owner, lifecycle, previous => ({
      ...previous, loading: true, error: null, status: null,
    }));
    try {
      const result = await getSharingPresets(supabase);
      if (result.error) {
        commit(owner, lifecycle, previous => ({
          ...previous, presets: null, loading: false,
          error: publicErrorMessage(result.error, 'privacy'),
        }));
        return;
      }
      commit(owner, lifecycle, previous => ({
        ...previous, presets: (result.data ?? []) as SharingPreset[],
        loading: false, error: null,
      }));
    } catch (cause) {
      commit(owner, lifecycle, previous => ({
        ...previous, presets: null, loading: false,
        error: publicErrorMessage(cause, 'privacy'),
      }));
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

  async function toggle(audience: SharingAudience, permissionKey: SharingPermissionKey, allowed: boolean) {
    if (!userId || loading || !presets || busyKey || actionLockRef.current) return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const key = `${audience}:${permissionKey}`;
    actionLockRef.current = true;
    commit(owner, lifecycle, previous => ({
      ...previous, busyKey: key, status: null, error: null,
    }));
    try {
      const result = await setSharingPreset(supabase, audience, permissionKey, allowed);
      if (lifecycleRef.current !== lifecycle) return;
      if (result.error) {
        // A lost response may have been applied by the server; never
        // assume the original value or send a second blind write.
        await refresh(owner, lifecycle);
        commit(owner, lifecycle, previous => ({
          ...previous,
          error: publicErrorMessage(result.error, 'privacy')
            + ' Vérifiez les valeurs actualisées avant un nouvel essai.',
        }));
        return;
      }
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, previous => ({
        ...previous, status: 'Réglage enregistré.',
      }));
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, previous => ({
        ...previous, error: publicErrorMessage(cause, 'privacy')
          + ' Vérifiez les valeurs actualisées avant un nouvel essai.',
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, previous => ({ ...previous, busyKey: null }));
    }
  }

  return <section aria-labelledby="privacy-title">
    <h1 id="privacy-title">Confidentialité et partage</h1>
    <p>Une information sans permission reste privée. Les réglages ci-dessous sont les valeurs générales ; vous pouvez aussi définir des exceptions depuis le Cercle.</p>
    <p>Une règle « Amis proches » explicite peut être plus restrictive ou plus permissive que la règle « Amis ». Sans règle spécifique, les amis proches héritent du réglage « Amis ».</p>
    {loading ? <p role="status">Chargement de vos réglages de partage…</p> : null}
    {status ? <p role="status">{status}</p> : null}
    {error ? <div>
      <p role="alert">{error}</p>
      <p>Les permissions n’ont pas pu être vérifiées. Les cases ci-dessous restent indisponibles jusqu’à un chargement réussi.</p>
      <button type="button" disabled={busyKey !== null}
        onClick={() => setReload(previous => previous + 1)}>Réessayer le chargement</button>
    </div> : null}
    <table>
      <caption>Partage par défaut</caption>
      <thead><tr><th scope="col">Information</th><th scope="col">Amis</th><th scope="col">Amis proches</th></tr></thead>
      <tbody>{permissions.map(permission => {
        const friend = presets ? resolvedSharingPermission(presets, 'friend', permission.key) : false;
        const close = presets ? resolvedSharingPermission(presets, 'close_friend', permission.key) : false;
        const unavailable = loading || !presets || Boolean(error) || busyKey !== null;
        return <tr key={permission.key}>
          <th scope="row"><strong>{permission.label}</strong><small>{' — '}{permission.description}</small></th>
          <td><input aria-label={`${permission.label} — Amis`} type="checkbox"
            checked={friend} disabled={unavailable}
            onChange={event => void toggle('friend', permission.key, event.target.checked)} /></td>
          <td><input aria-label={`${permission.label} — Amis proches`} type="checkbox"
            checked={close} disabled={unavailable}
            onChange={event => void toggle('close_friend', permission.key, event.target.checked)} /></td>
        </tr>;
      })}</tbody>
    </table>
    <p><small>Ces cases représentent les autorisations effectives par catégorie, hors exceptions individuelles. Aucun changement n’est appliqué avant la confirmation du serveur.</small></p>
  </section>;
}
