import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { visibleAccountState } from '../lib/account-state';

type Row={
  session_id:string;
  activity_label:string;
  origin:'planned'|'spontaneous';
  result_status:'completed_as_planned'|'completed_adapted'|'completed_spontaneous'|'cancelled';
  display_date:string;
  duration_minutes:number|null;
  distance_meters:number|null;
  feeling_score:number|null;
  was_moved:boolean;
  reason_labels:string[];
};

const resultLabels:Record<Row['result_status'],string>={
  completed_as_planned:'Réalisée comme prévu',
  completed_adapted:'Réalisée avec adaptation',
  completed_spontaneous:'Réalisée spontanément',
  cancelled:'Annulée',
};

type HistoryState = {
  userId: string | null;
  rows: Row[] | null;
  error: string | null;
  loading: boolean;
};

export function HistoryPage(){
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<HistoryState>({
    userId: null, rows: null, error: null, loading: true,
  });
  const [attempt, setAttempt] = useState(0);
  // Hide the previous account's history immediately, before useEffect runs.
  const { rows, loading, error } = visibleAccountState(stored, userId, {
    userId, rows: null, error: null, loading: true,
  });

  useEffect(()=>{
    let active=true;
    if (!userId) return () => { active = false; };
    setStored({ userId, rows: null, error: null, loading: true });
    void (async()=>{
      try{
        const result=await getSessionHistory(supabase,50);
        if(!active)return;
        if(result.error){
          setStored({
            userId, rows: null, loading: false,
            error: publicErrorMessage(result.error, 'history'),
          });
        }else{
          setStored({ userId, rows: (result.data??[]) as Row[], error: null, loading: false });
        }
      }catch(cause){
        if(active)setStored({
          userId, rows: null, loading: false,
          error: publicErrorMessage(cause, 'history'),
        });
      }
    })();
    return()=>{active=false;};
  },[userId,attempt]);

  return <section>
    <h1>Historique</h1>
    <p>Les séances à venir restent dans la semaine. Cet historique contient uniquement les séances déjà renseignées.</p>
    {loading?<p role="status">Chargement de l’historique…</p>:null}
    {error?<div>
      <p role="alert">{error}</p>
      <p>L’historique n’a pas pu être vérifié. Cela ne signifie pas qu’aucune séance n’existe.</p>
      <button type="button" onClick={() => setAttempt((previous) => previous + 1)}>Réessayer le chargement</button>
    </div>:null}
    {!loading&&!error&&rows?.length===0?<p>Aucune séance enregistrée.</p>:null}
    {!loading&&!error&&rows&&rows.length>0?<ul>{rows.map(row=><li key={row.session_id}>
      <p><strong>{row.activity_label}</strong> — {new Date(`${row.display_date}T12:00:00`).toLocaleDateString('fr-FR')} — {resultLabels[row.result_status]}</p>
      {row.was_moved?<p>Cette séance a été déplacée ou replanifiée.</p>:null}
      {row.duration_minutes||row.distance_meters?<p>
        {row.duration_minutes?`${row.duration_minutes} min`:''}
        {row.duration_minutes&&row.distance_meters?' — ':''}
        {row.distance_meters?`${(row.distance_meters/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})} km`:''}
      </p>:null}
      {row.feeling_score!==null?<p>Ressenti après séance : {row.feeling_score}</p>:null}
      {row.reason_labels.length>0?<p>Raisons renseignées : {row.reason_labels.join(', ')}</p>:null}
      <Link to={`/seances/${row.session_id}`}>Voir la séance</Link>
    </li>)}</ul>:null}
  </section>;
}
