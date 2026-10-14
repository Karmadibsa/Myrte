import { useEffect,useState } from 'react';
import { Link } from 'react-router';
import { getSessionHistory } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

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

export function HistoryPage(){
  const [rows,setRows]=useState<Row[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);

  useEffect(()=>{
    let cancelled=false;
    void (async()=>{
      try{
        const result=await getSessionHistory(supabase,50);
        if(cancelled)return;
        if(result.error)setError(publicErrorMessage(result.error, 'history'));
        else setRows((result.data??[]) as Row[]);
      }catch(cause){
        if(!cancelled)setError(publicErrorMessage(cause, 'history'));
      }finally{
        if(!cancelled)setLoading(false);
      }
    })();
    return()=>{cancelled=true;};
  },[]);

  return <section>
    <h1>Historique</h1>
    <p>Les séances à venir restent dans la semaine. Cet historique contient uniquement les séances déjà renseignées.</p>
    {loading?<p role="status">Chargement de l’historique…</p>:null}
    {error?<p role="alert">{error}</p>:null}
    {!loading&&rows.length===0?<p>Aucune séance enregistrée.</p>:<ul>{rows.map(row=><li key={row.session_id}>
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
    </li>)}</ul>}
  </section>;
}
