import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  getMyPracticeProfile,
  getMyProfile,
  getPracticeProfileChanges,
  signOut,
  updateProfileSettings,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { getLocalDataRisk } from '../offline/local-data-risk';
import { publicErrorMessage } from '../lib/user-errors';
import { detachBrowserPushForSignOut } from '../notifications/push';

type Profile = {
  display_name: string;
  social_handle: string | null;
  timezone: string;
  review_day_of_week: number | null;
  review_time_local: string | null;
};
type PracticeProfile = {
  current_situation: 'starting' | 'restarting' | 'irregular' | 'stable' | 'other';
  why_text: string | null;
  goal_text: string | null;
  realistic_min_sessions_per_week: number;
  normal_sessions_per_week: number;
};
type Change = { id:string; field_name:string; old_value:unknown; new_value:unknown; source:string; changed_at:string };

export function ProfilePage() {
  const navigate=useNavigate();
  const { user } = useAuth();
  const [profile,setProfile]=useState<Profile|null>(null);
  const [practice,setPractice]=useState<PracticeProfile|null>(null);
  const [changes,setChanges]=useState<Change[]>([]);
  const [reviewEnabled,setReviewEnabled]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [status,setStatus]=useState<string|null>(null);

  async function refresh(){
    setError(null);
    try{
      const [profileResult,practiceResult,changesResult]=await Promise.all([
        getMyProfile(supabase),getMyPracticeProfile(supabase),getPracticeProfileChanges(supabase),
      ]);
      if(profileResult.error)setError(publicErrorMessage(profileResult.error, 'profile')); else {
        const row=profileResult.data as Profile|null; setProfile(row); setReviewEnabled(Boolean(row?.review_day_of_week && row?.review_time_local));
      }
      if(practiceResult.error)setError(publicErrorMessage(practiceResult.error, 'profile')); else setPractice(practiceResult.data as PracticeProfile|null);
      if(changesResult.error)setError(publicErrorMessage(changesResult.error, 'profile')); else setChanges((changesResult.data??[]) as Change[]);
    }catch(cause){
      setError(publicErrorMessage(cause, 'profile'));
    }
  }
  useEffect(()=>{void refresh();},[]);

  async function onSubmit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault(); if(!profile||!practice||busy)return;
    const form=new FormData(event.currentTarget);
    const min=Number(form.get('realisticMin'));
    const normal=Number(form.get('normalRhythm'));
    if(min>normal){setError('Le minimum réaliste ne peut pas dépasser le rythme normal.');return;}
    setBusy(true);setError(null);setStatus(null);
    try{
      const result=await updateProfileSettings(supabase,{
        displayName:String(form.get('displayName')??''),
        socialHandle:String(form.get('socialHandle')??'')||undefined,
        currentSituation:String(form.get('currentSituation')) as PracticeProfile['current_situation'],
        whyText:String(form.get('whyText')??'')||undefined,
        goalText:String(form.get('goalText')??'')||undefined,
        realisticMinSessionsPerWeek:min,
        normalSessionsPerWeek:normal,
        reviewDayOfWeek:reviewEnabled?Number(form.get('reviewDay')):undefined,
        reviewTimeLocal:reviewEnabled?String(form.get('reviewTime')??''):undefined,
        timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||profile.timezone||'Europe/Paris',
      });
      if(result.error)setError(publicErrorMessage(result.error, 'profile')); else {setStatus('Profil et repères enregistrés.');await refresh();}
    }catch(cause){
      setError(publicErrorMessage(cause, 'profile'));
    }finally{
      setBusy(false);
    }
  }

  async function onSignOut(){
    if(busy || !user)return;
    setBusy(true);setError(null);setStatus(null);

    try{
      // Signing out purges local data. Make that consequence explicit before
      // removing the Push subscription or mutating the Auth session.
      const risk = await getLocalDataRisk(user.id);
      if (risk.draftCount > 0 || risk.unsyncedCount > 0) {
        const warning = `Ce navigateur contient ${risk.draftCount} brouillon(s) et ${risk.unsyncedCount} saisie(s) non synchronisée(s). La déconnexion les effacera de cet appareil, même si elles n'ont jamais atteint le serveur. Voulez-vous vraiment vous déconnecter ? Vous pouvez d'abord télécharger vos saisies locales depuis « Mes données ».`;
        if (!window.confirm(warning)) {
          setStatus('Déconnexion annulée. Vos saisies locales ont été conservées.');
          return;
        }
      }

      const pushCleanup=await detachBrowserPushForSignOut();
      const result=await signOut(supabase);

      if(result.error){
        setError(publicErrorMessage(result.error, 'profile'));
        if(!pushCleanup.remoteRevoked||!pushCleanup.browserUnsubscribed){
          setStatus('La déconnexion a échoué, mais Myrte a tenté de détacher les notifications de cet appareil.');
        }
        return;
      }

      navigate('/connexion',{replace:true});
    }catch(cause){
      setError(publicErrorMessage(cause, 'profile'));
    }finally{
      setBusy(false);
    }
  }

  if(error&&(!profile||!practice))return <p role="alert">{error}</p>;
  if(!profile||!practice)return <p role="status">Chargement du profil…</p>;

  return <section aria-labelledby="profile-title">
    <h1 id="profile-title">Profil et repères</h1>
    <p>Ces valeurs restent vos propres repères. Les modifier n’est pas présenté comme une progression ou une régression.</p>
    {status?<p role="status">{status}</p>:null}{error?<p role="alert">{error}</p>:null}
    <form key={`${profile.display_name}:${practice.normal_sessions_per_week}:${profile.review_day_of_week}`} onSubmit={onSubmit} aria-busy={busy}>
      <h2>Profil</h2>
      <p><label>Nom ou pseudo <input name="displayName" defaultValue={profile.display_name} required maxLength={80}/></label></p>
      <p><label>Identifiant social <input name="socialHandle" defaultValue={profile.social_handle??''} minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+"/></label></p>
      <p><label>Situation actuelle <select name="currentSituation" defaultValue={practice.current_situation}>
        <option value="starting">Je commence</option><option value="restarting">Je reprends</option><option value="irregular">Ma pratique est irrégulière</option><option value="stable">Ma pratique est plutôt stable</option><option value="other">Autre</option>
      </select></label></p>
      <h2>Pourquoi et objectif</h2>
      <p><label>Pourquoi personnel <textarea name="whyText" rows={3} maxLength={2000} defaultValue={practice.why_text??''}/></label></p>
      <p><label>Objectif actuel <textarea name="goalText" rows={3} maxLength={2000} defaultValue={practice.goal_text??''}/></label></p>
      <h2>Rythme</h2>
      <p><label>Minimum réaliste <input name="realisticMin" type="number" min={0} max={21} defaultValue={practice.realistic_min_sessions_per_week} required/></label></p>
      <p><label>Rythme normal <input name="normalRhythm" type="number" min={0} max={21} defaultValue={practice.normal_sessions_per_week} required/></label></p>
      <h2>Bilan hebdomadaire</h2>
      <p><label><input type="checkbox" checked={reviewEnabled} onChange={(event)=>setReviewEnabled(event.target.checked)}/> Définir un moment habituel pour mon bilan</label></p>
      {reviewEnabled?<><p><label>Jour <select name="reviewDay" defaultValue={profile.review_day_of_week??7}><option value={1}>Lundi</option><option value={2}>Mardi</option><option value={3}>Mercredi</option><option value={4}>Jeudi</option><option value={5}>Vendredi</option><option value={6}>Samedi</option><option value={7}>Dimanche</option></select></label></p><p><label>Heure <input name="reviewTime" type="time" defaultValue={profile.review_time_local?.slice(0,5)??'18:00'} required/></label></p></>:null}
      <button type="submit" disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button>
    </form>
    <h2>Historique léger des changements</h2>
    {changes.length===0?<p>Aucun changement important enregistré.</p>:<ul>{changes.map(change=><li key={change.id}>{new Date(change.changed_at).toLocaleString('fr-FR')} — {change.field_name} modifié</li>)}</ul>}
    <section aria-labelledby="session-title">
      <h2 id="session-title">Session</h2>
      <p>La déconnexion efface les brouillons et saisies hors ligne conservés sur cet appareil. Elle retire aussi, au mieux des capacités du navigateur, l’abonnement Push de cet appareil.</p>
      <p><Link to="/parametres/donnees">Télécharger mes saisies locales avant de me déconnecter</Link></p>
      <button type="button" disabled={busy} onClick={()=>void onSignOut()}>Se déconnecter</button>
    </section>
  </section>;
}
