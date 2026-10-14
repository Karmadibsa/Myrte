import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  blockUser,
  clearPersonSharingOverride,
  getCircleRelationships,
  getEffectiveSharingForPerson,
  getPersonNotificationPreferences,
  getSocialProfileSummary,
  getPersonSharingOverrides,
  removeFriendship,
  setCloseFriend,
  setPersonNotificationPreference,
  setPersonSharingOverride,
  clearPersonNotificationPreference,
  type NotificationCategory,
  type SharingPermissionKey,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

const permissions: Array<{ key: SharingPermissionKey; label: string }> = [
  { key: 'completed_activity', label: 'Activité réalisée' },
  { key: 'activity_type', label: 'Type d’activité' },
  { key: 'result_status', label: 'Résultat de séance' },
  { key: 'planned_activity', label: 'Activité prévue' },
  { key: 'planned_day', label: 'Jour prévu' },
  { key: 'planned_exact_time', label: 'Heure prévue' },
  { key: 'duration_distance', label: 'Durée et distance' },
  { key: 'moved_cancelled', label: 'Déplacement ou annulation' },
  { key: 'goal_text', label: 'Objectif' },
  { key: 'feeling', label: 'Ressenti' },
  { key: 'reasons', label: 'Raisons d’écart' },
];

type Relationship = {
  friendship_id: string;
  other_user_id: string;
  display_name: string;
  social_handle: string | null;
  relationship_status: string;
  is_close_friend: boolean;
};
type Override = { permission_key: SharingPermissionKey; allowed: boolean };
type Effective = { permission_key: SharingPermissionKey; allowed: boolean };
type PersonNotificationPreference = { category: NotificationCategory; enabled: boolean };
type SocialProfileSummary = { goal_text: string | null };

export function RelationPage() {
  const { relationId } = useParams();
  const navigate = useNavigate();
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [effective, setEffective] = useState<Effective[]>([]);
  const [personNotifications, setPersonNotifications] = useState<PersonNotificationPreference[]>([]);
  const [socialProfile, setSocialProfile] = useState<SocialProfileSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    setLoading(true);
    try {
      const relationshipsResult = await getCircleRelationships(supabase);
      if (relationshipsResult.error) { setError(publicErrorMessage(relationshipsResult.error, 'social')); return; }
      const relation = ((relationshipsResult.data ?? []) as Relationship[]).find((item) => item.friendship_id === relationId) ?? null;
      setRelationship(relation);
      if (!relation || relation.relationship_status !== 'accepted') return;
      const [
        overrideResult,
        effectiveResult,
        personNotificationResult,
        socialProfileResult,
      ] = await Promise.all([
        getPersonSharingOverrides(supabase, relation.other_user_id),
        getEffectiveSharingForPerson(supabase, relation.other_user_id),
        getPersonNotificationPreferences(supabase, relation.other_user_id),
        getSocialProfileSummary(supabase, relation.other_user_id),
      ]);
      if (overrideResult.error) setError(publicErrorMessage(overrideResult.error, 'social'));
      else setOverrides((overrideResult.data ?? []) as Override[]);
      if (effectiveResult.error) setError(publicErrorMessage(effectiveResult.error, 'social'));
      else setEffective((effectiveResult.data ?? []) as Effective[]);
      if (personNotificationResult.error) setError(publicErrorMessage(personNotificationResult.error, 'social'));
      else setPersonNotifications((personNotificationResult.data ?? []) as PersonNotificationPreference[]);
      if (socialProfileResult.error) setError(publicErrorMessage(socialProfileResult.error, 'social'));
      else setSocialProfile((((socialProfileResult.data ?? []) as SocialProfileSummary[])[0]) ?? null);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void refresh(); }, [relationId]);

  const overrideMap = useMemo(() => new Map(overrides.map((item) => [item.permission_key, item.allowed])), [overrides]);
  const effectiveMap = useMemo(() => new Map(effective.map((item) => [item.permission_key, item.allowed])), [effective]);
  const personNotificationMap = useMemo(() => new Map(personNotifications.map((item) => [item.category, item.enabled])), [personNotifications]);

  async function updateOverride(permissionKey: SharingPermissionKey, value: 'inherit' | 'allow' | 'deny') {
    if (!relationship || busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = value === 'inherit'
        ? await clearPersonSharingOverride(supabase, relationship.other_user_id, permissionKey)
        : await setPersonSharingOverride(supabase, relationship.other_user_id, permissionKey, value === 'allow');
      if (result.error) setError(publicErrorMessage(result.error, 'social'));
      else { setStatus('Exception enregistrée.'); await refresh(); }
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }


  async function updatePersonNotification(category: NotificationCategory, value: 'inherit' | 'allow' | 'deny') {
    if (!relationship || busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = value === 'inherit'
        ? await clearPersonNotificationPreference(supabase, relationship.other_user_id, category)
        : await setPersonNotificationPreference(supabase, relationship.other_user_id, category, value === 'allow');
      if (result.error) setError(publicErrorMessage(result.error, 'social'));
      else { setStatus('Préférence de notification enregistrée.'); await refresh(); }
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  async function toggleCloseFriend() {
    if (!relationship || busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await setCloseFriend(supabase, relationship.other_user_id, !relationship.is_close_friend);
      if (result.error) setError(publicErrorMessage(result.error, 'social'));
      else { setStatus('Niveau de relation enregistré.'); await refresh(); }
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!relationship || busy || !window.confirm(`Retirer ${relationship.display_name} de vos amis ?`)) return;
    setBusy(true); setError(null);
    try {
      const result = await removeFriendship(supabase, relationship.friendship_id);
      if (result.error) { setError(publicErrorMessage(result.error, 'social')); return; }
      navigate('/cercle', { replace: true });
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  async function block() {
    if (!relationship || busy || !window.confirm(`Bloquer ${relationship.display_name} ? La relation sera supprimée et les accès seront révoqués.`)) return;
    setBusy(true); setError(null);
    try {
      const result = await blockUser(supabase, relationship.other_user_id);
      if (result.error) { setError(publicErrorMessage(result.error, 'social')); return; }
      navigate('/cercle', { replace: true });
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p role="status">Chargement de la relation…</p>;
  if (error && !relationship) return <p role="alert">{error}</p>;
  if (!relationship || relationship.relationship_status !== 'accepted') return <section><h1>Relation indisponible</h1><p>Cette relation n’est pas active ou n’est plus accessible.</p><Link to="/cercle">Retour au Cercle</Link></section>;

  return <section aria-labelledby="relation-title">
    <h1 id="relation-title">{relationship.display_name}</h1>
    <p>{relationship.social_handle ? `@${relationship.social_handle}` : 'Aucun identifiant public affiché.'}</p>
    {socialProfile?.goal_text ? <section aria-labelledby="shared-goal-title">
      <h2 id="shared-goal-title">Objectif partagé</h2>
      <p>{socialProfile.goal_text}</p>
    </section> : null}
    <p><Link to="/cercle">Retour au Cercle</Link></p>
    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error}</p> : null}

    <h2>Niveau de relation</h2>
    <p>Cette information indique uniquement comment <strong>vous</strong> classez cette personne. Myrte ne révèle pas comment elle vous classe.</p>
    <label><input type="checkbox" checked={relationship.is_close_friend} disabled={busy} onChange={() => void toggleCloseFriend()} /> Ami proche</label>

    <h2>Ce que cette personne peut voir</h2>
    <p>« Hériter » utilise votre réglage général Amis ou Amis proches. La colonne effective montre le résultat calculé côté serveur.</p>
    <table>
      <thead><tr><th scope="col">Information</th><th scope="col">Exception</th><th scope="col">Visible actuellement</th></tr></thead>
      <tbody>{permissions.map((permission) => {
        const override = overrideMap.has(permission.key) ? (overrideMap.get(permission.key) ? 'allow' : 'deny') : 'inherit';
        return <tr key={permission.key}>
          <th scope="row">{permission.label}</th>
          <td><select aria-label={`${permission.label} — exception`} value={override} disabled={busy} onChange={(event) => void updateOverride(permission.key, event.target.value as 'inherit' | 'allow' | 'deny')}>
            <option value="inherit">Hériter du réglage général</option>
            <option value="allow">Autoriser pour cette personne</option>
            <option value="deny">Refuser pour cette personne</option>
          </select></td>
          <td>{effectiveMap.get(permission.key) ? 'Oui' : 'Non'}</td>
        </tr>;
      })}</tbody>
    </table>

    <h2>Notifications venant de cette personne</h2>
    <p>Ces réglages modifient uniquement les notifications que vous recevez de cette personne. Ils ne changent ni l’amitié ni ce qu’elle peut voir.</p>
    <table>
      <thead><tr><th scope="col">Type</th><th scope="col">Réglage</th></tr></thead>
      <tbody>{([
        ['encouragement_received', 'Encouragements'],
        ['support_request_received', 'Demandes d’encouragement'],
      ] as Array<[NotificationCategory,string]>).map(([category,label]) => {
        const current = personNotificationMap.has(category) ? (personNotificationMap.get(category) ? 'allow' : 'deny') : 'inherit';
        return <tr key={category}><th scope="row">{label}</th><td>
          <select value={current} disabled={busy} onChange={(event) => void updatePersonNotification(category, event.target.value as 'inherit' | 'allow' | 'deny')}>
            <option value="inherit">Utiliser mon réglage général</option>
            <option value="allow">Autoriser pour cette personne</option>
            <option value="deny">Désactiver pour cette personne</option>
          </select>
        </td></tr>;
      })}</tbody>
    </table>

    <h2>Relation</h2>
    <button type="button" disabled={busy} onClick={() => void remove()}>Retirer de mes amis</button>{' '}
    <button type="button" disabled={busy} onClick={() => void block()}>Bloquer</button>
  </section>;
}
