import { useEffect, useMemo, useState } from 'react';
import { getNotificationPreferences, setNotificationPreference, setNotificationQuietHours, type NotificationCategory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { disableBrowserPush, enableBrowserPush, getBrowserPushSubscription, pushSupportState } from '../notifications/push';

const categories: Array<{ key: NotificationCategory; label: string; description: string }> = [
  { key: 'session_reminder', label: 'Séances avec une heure précise', description: 'Rappel avant une séance planifiée avec un horaire.' },
  { key: 'weekly_review_reminder', label: 'Bilan hebdomadaire', description: 'Rappel autour du moment choisi pour votre bilan.' },
  { key: 'encouragement_received', label: 'Encouragements reçus', description: 'Lorsqu’un ami vous envoie Bravo, Courage ou Bien joué.' },
  { key: 'support_request_received', label: 'Demandes d’encouragement', description: 'Autorise vos Amis proches à vous adresser une demande volontaire de soutien.' },
  { key: 'friendship_action', label: 'Demandes d’ami', description: 'Actions qui nécessitent votre réponse.' },
];

type Preference = { category: NotificationCategory; enabled: boolean; quiet_hours_start: string | null; quiet_hours_end: string | null };

export function NotificationSettingsPage() {
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [quietStart, setQuietStart] = useState('22:00');
  const [quietEnd, setQuietEnd] = useState('08:00');
  const [quietEnabled, setQuietEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pushState, setPushState] = useState<'unsupported' | NotificationPermission>(() => pushSupportState());
  const [browserSubscribed, setBrowserSubscribed] = useState(false);

  async function refresh() {
    try {
      const result = await getNotificationPreferences(supabase);
      if (result.error) { setError(result.error.message); return; }
      const rows = (result.data ?? []) as Preference[];
      setPreferences(rows);
      const withQuiet = rows.find((row) => row.quiet_hours_start && row.quiet_hours_end);
      setQuietEnabled(Boolean(withQuiet));
      if (withQuiet) {
        setQuietStart(withQuiet.quiet_hours_start!.slice(0, 5));
        setQuietEnd(withQuiet.quiet_hours_end!.slice(0, 5));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'notification_preferences_load_failed');
    }
  }
  useEffect(() => {
    void refresh();
    void getBrowserPushSubscription()
      .then((subscription) => setBrowserSubscribed(Boolean(subscription)))
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : 'push_subscription_state_failed');
      });
  }, []);

  const enabled = useMemo(() => new Map(preferences.map((preference) => [preference.category, preference.enabled])), [preferences]);

  async function saveCategory(category: NotificationCategory, value: boolean) {
    if (busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const current = preferences.find((preference) => preference.category === category);
      const result = await setNotificationPreference(
        supabase,
        category,
        value,
        current?.quiet_hours_start ?? null,
        current?.quiet_hours_end ?? null,
      );
      if (result.error) setError(result.error.message);
      else { setStatus('Préférence enregistrée.'); await refresh(); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'notification_preference_update_failed');
    } finally {
      setBusy(false);
    }
  }


  async function enablePush() {
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await enableBrowserPush(import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '');
      setPushState(pushSupportState());
      setBrowserSubscribed(Boolean(result.subscription));
      if (result.permission === 'granted') setStatus('Notifications système activées sur cet appareil.');
      else setStatus('La permission système n’a pas été accordée. Myrte reste utilisable normalement.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'push_enable_failed');
    } finally { setBusy(false); }
  }

  async function disablePush() {
    setBusy(true); setError(null); setStatus(null);
    try {
      await disableBrowserPush();
      setBrowserSubscribed(false);
      setPushState(pushSupportState());
      setStatus('Notifications système désactivées sur cet appareil.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'push_disable_failed');
    } finally { setBusy(false); }
  }

  async function saveQuietHoursForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(null); setStatus(null);
    try {
      const result = await setNotificationQuietHours(
        supabase,
        quietEnabled ? quietStart || null : null,
        quietEnabled ? quietEnd || null : null,
      );
      if (result.error) setError(result.error.message);
      else { setStatus('Plage de silence enregistrée.'); await refresh(); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'quiet_hours_update_failed');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="notifications-title">
    <h1 id="notifications-title">Notifications</h1>
    <p>Ces réglages préparent ce que Myrte pourra notifier. La permission système du navigateur n’est jamais demandée automatiquement au chargement.</p>
    <section aria-labelledby="system-notifications-title">
      <h2 id="system-notifications-title">Notifications sur cet appareil</h2>
      {pushState === 'unsupported' ? <p>Ce navigateur ne prend pas en charge les notifications Push utilisables par Myrte.</p> : null}
      {pushState === 'denied' ? <p>Les notifications sont bloquées dans le navigateur. Myrte ne redemandera pas automatiquement la permission.</p> : null}
      {pushState !== 'unsupported' && pushState !== 'denied' && !browserSubscribed ? <>
        <p>L’activation ci-dessous déclenche seulement après votre action la demande de permission du navigateur.</p>
        <button type="button" disabled={busy} onClick={() => void enablePush()}>Activer les notifications sur cet appareil</button>
      </> : null}
      {browserSubscribed ? <>
        <p>Un abonnement Push est actif pour cet appareil.</p>
        <button type="button" disabled={busy} onClick={() => void disablePush()}>Désactiver sur cet appareil</button>
      </> : null}
    </section>
    {status ? <p role="status">{status}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
    <h2>Catégories</h2>
    <ul>{categories.map((category) => <li key={category.key}>
      <label><input type="checkbox" checked={enabled.get(category.key) ?? false} disabled={busy} onChange={(event) => void saveCategory(category.key, event.target.checked)} /> <strong>{category.label}</strong></label>
      <p>{category.description}</p>
    </li>)}</ul>
    <form onSubmit={saveQuietHoursForm}>
      <h2>Plage de silence</h2>
      <p>Pendant cette plage, aucune notification non essentielle n’est envoyée.</p>
      <p><label><input
        type="checkbox"
        checked={quietEnabled}
        disabled={busy}
        onChange={(event) => setQuietEnabled(event.target.checked)}
      /> Utiliser une plage de silence</label></p>
      <label>Début <input
        type="time"
        value={quietStart}
        onChange={(event) => setQuietStart(event.target.value)}
        required={quietEnabled}
        disabled={busy || !quietEnabled}
      /></label>{' '}
      <label>Fin <input
        type="time"
        value={quietEnd}
        onChange={(event) => setQuietEnd(event.target.value)}
        required={quietEnabled}
        disabled={busy || !quietEnabled}
      /></label>{' '}
      <button type="submit" disabled={busy}>{quietEnabled ? 'Enregistrer la plage' : 'Désactiver la plage'}</button>
    </form>
  </section>;
}
