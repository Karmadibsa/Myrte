import { useEffect, useMemo, useState } from 'react';
import {
  createCustomActivity,
  getMyActivityPreferences,
  getSystemAndOwnActivityTypes,
  hideCustomActivity,
  removeActivityPreference,
  setActivityPreference,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type Activity = { id:string; label:string; is_system:boolean; supports_duration:boolean; supports_distance:boolean; owner_user_id:string|null };
type Preference = { activity_type_id:string; sort_order:number };

export function ActivitiesSettingsPage(){
  const [activities,setActivities]=useState<Activity[]>([]);
  const [preferences,setPreferences]=useState<Preference[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [status,setStatus]=useState<string|null>(null);

  async function refresh(){
    setError(null);
    try{
      const [activityResult,preferenceResult]=await Promise.all([getSystemAndOwnActivityTypes(supabase),getMyActivityPreferences(supabase)]);
      if(activityResult.error)setError(publicErrorMessage(activityResult.error, 'activities'));else setActivities((activityResult.data??[]) as Activity[]);
      if(preferenceResult.error)setError(publicErrorMessage(preferenceResult.error, 'activities'));else setPreferences((preferenceResult.data??[]) as Preference[]);
    }catch(cause){
      setError(publicErrorMessage(cause, 'activities'));
    }
  }
  useEffect(()=>{void refresh();},[]);
  const preferredIds=useMemo(()=>new Set(preferences.map(item=>item.activity_type_id)),[preferences]);

  async function toggle(activity:Activity,enabled:boolean){
    if(busy)return;
    setBusy(true);setError(null);setStatus(null);
    try{
      const result=enabled?await setActivityPreference(supabase,activity.id,preferences.length):await removeActivityPreference(supabase,activity.id);
      if(result.error)setError(publicErrorMessage(result.error, 'activities'));else{setStatus('Activités fréquentes mises à jour.');await refresh();}
    }catch(cause){
      setError(publicErrorMessage(cause, 'activities'));
    }finally{
      setBusy(false);
    }
  }

  async function create(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;
    setBusy(true);setError(null);setStatus(null);
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    try{
      const result=await createCustomActivity(supabase,{
        label:String(form.get('label')??''),
        supportsDuration:form.get('supportsDuration')==='on',
        supportsDistance:form.get('supportsDistance')==='on',
      });
      if(result.error){setError(publicErrorMessage(result.error, 'activities'));return;}
      const row=result.data as {id:string}|null;
      if(row?.id){
        const preferenceResult=await setActivityPreference(supabase,row.id,preferences.length);
        if(preferenceResult.error){
          setError(publicErrorMessage(preferenceResult.error, 'activities'));
          await refresh();
          return;
        }
      }
      formElement.reset();setStatus('Activité personnalisée ajoutée.');await refresh();
    }catch(cause){
      setError(publicErrorMessage(cause, 'activities'));
    }finally{
      setBusy(false);
    }
  }

  async function hide(activity:Activity){
    if(busy||activity.is_system||!window.confirm(`Masquer ${activity.label} ? Les anciennes séances restent conservées.`))return;
    setBusy(true);setError(null);setStatus(null);
    try{
      const result=await hideCustomActivity(supabase,activity.id);
      if(result.error)setError(publicErrorMessage(result.error, 'activities'));else{setStatus('Activité masquée.');await refresh();}
    }catch(cause){
      setError(publicErrorMessage(cause, 'activities'));
    }finally{
      setBusy(false);
    }
  }

  return <section aria-labelledby="activities-title">
    <h1 id="activities-title">Mes activités</h1>
    <p>Les activités fréquentes sont proposées en priorité lors de la création d’une séance. Retirer ou masquer une activité ne supprime jamais l’historique des séances.</p>
    {status?<p role="status">{status}</p>:null}{error?<p role="alert">{error}</p>:null}
    <h2>Activités disponibles</h2>
    <ul>{activities.map(activity=><li key={activity.id}>
      <label><input type="checkbox" checked={preferredIds.has(activity.id)} disabled={busy} onChange={event=>void toggle(activity,event.target.checked)}/> {activity.label}</label>
      {activity.supports_duration?' — durée':''}{activity.supports_distance?' — distance':''}
      {!activity.is_system?<>{' '}<button type="button" disabled={busy} onClick={()=>void hide(activity)}>Masquer</button></>:null}
    </li>)}</ul>
    <form onSubmit={create}>
      <h2>Ajouter une activité personnalisée</h2>
      <p><label>Nom <input name="label" required minLength={1} maxLength={80}/></label></p>
      <p><label><input type="checkbox" name="supportsDuration" defaultChecked/> La durée est pertinente</label></p>
      <p><label><input type="checkbox" name="supportsDistance"/> La distance est pertinente</label></p>
      <button type="submit" disabled={busy}>Ajouter</button>
    </form>
  </section>;
}
