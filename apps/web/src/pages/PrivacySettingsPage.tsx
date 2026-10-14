import { useEffect, useMemo, useState } from 'react';
import { getSharingPresets, setSharingPreset, type SharingAudience, type SharingPermissionKey } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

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

type Preset = { audience: SharingAudience; permission_key: SharingPermissionKey; allowed: boolean };

export function PrivacySettingsPage() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function refresh() {
    try {
      const result = await getSharingPresets(supabase);
      if (result.error) setError(publicErrorMessage(result.error, 'privacy'));
      else setPresets((result.data ?? []) as Preset[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'privacy'));
    }
  }
  useEffect(() => { void refresh(); }, []);

  const values = useMemo(() => new Map(presets.map((preset) => [`${preset.audience}:${preset.permission_key}`, preset.allowed])), [presets]);

  async function toggle(audience: SharingAudience, permissionKey: SharingPermissionKey, allowed: boolean) {
    const key = `${audience}:${permissionKey}`;
    setBusyKey(key);
    setError(null);
    setStatus(null);

    try {
      const result = await setSharingPreset(supabase, audience, permissionKey, allowed);
      if (result.error) {
        setError(publicErrorMessage(result.error, 'privacy'));
        return;
      }
      setStatus('Réglage enregistré.');
      await refresh();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'privacy'));
    } finally {
      setBusyKey(null);
    }
  }

  return <section aria-labelledby="privacy-title">
    <h1 id="privacy-title">Confidentialité et partage</h1>
    <p>Par défaut, une information non autorisée reste privée. Les réglages ci-dessous définissent les valeurs générales ; des exceptions peuvent ensuite être définies personne par personne depuis le Cercle.</p>
    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
    <table>
      <caption>Partage par défaut</caption>
      <thead><tr><th scope="col">Information</th><th scope="col">Amis</th><th scope="col">Amis proches</th></tr></thead>
      <tbody>{permissions.map((permission) => {
        const friend = values.get(`friend:${permission.key}`) ?? false;
        const close = values.get(`close_friend:${permission.key}`) ?? false;
        return <tr key={permission.key}>
          <th scope="row"><strong>{permission.label}</strong><br/><small>{permission.description}</small></th>
          <td><input aria-label={`${permission.label} — Amis`} type="checkbox" checked={friend} disabled={busyKey !== null} onChange={(event) => void toggle('friend', permission.key, event.target.checked)} /></td>
          <td><input aria-label={`${permission.label} — Amis proches`} type="checkbox" checked={close} disabled={busyKey !== null || friend} onChange={(event) => void toggle('close_friend', permission.key, event.target.checked)} /></td>
        </tr>;
      })}</tbody>
    </table>
    <p><small>Lorsqu’une information est visible aux Amis, elle l’est aussi au niveau général pour les Amis proches. Une exception individuelle peut toutefois être plus restrictive.</small></p>
  </section>;
}
