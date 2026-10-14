import { useEffect,useState } from 'react';
import { Link } from 'react-router';
import { getHomeSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type HomeSummary={today:string;planned_next:Array<{id:string;planned_date:string|null;planned_time:string|null;planned_week_start:string|null}>;pending_results:Array<{id:string;planned_date:string|null;planned_time:string|null}>;weekly_review_completed:boolean;latest_new_trend:null|{id:string;title:string;statement:string;numerator:number|null;denominator:number|null};study_actions:Array<{id:string;action_type:string;due_at:string|null;status:string}>};

export function HomePage(){
 const [data,setData]=useState<HomeSummary|null>(null);const [error,setError]=useState<string|null>(null);
 useEffect(()=>{void (async()=>{try{const r=await getHomeSummary(supabase);if(r.error)setError(publicErrorMessage(r.error, 'home'));else setData(r.data as HomeSummary);}catch(cause){setError(publicErrorMessage(cause, 'home'));}})();},[]);
 if(error)return <p role="alert">{error}</p>;if(!data)return <p role="status">Chargement…</p>;
 return <section><h1>Accueil</h1>
  <h2>À faire</h2>
  {data.pending_results.length===0&&data.weekly_review_completed&&data.study_actions.length===0?<p>Rien de particulier à renseigner pour le moment.</p>:<ul>
   {data.pending_results.map(s=><li key={s.id}><Link to={`/seances/${s.id}`}>Renseigner la séance du {s.planned_date}</Link></li>)}
   {!data.weekly_review_completed?<li><Link to="/suivi/bilans">Faire le bilan de la semaine</Link></li>:null}
   {data.study_actions.map(a=><li key={a.id}><Link to="/etude">Action Étude : {a.action_type}{a.due_at?` — ${new Date(a.due_at).toLocaleDateString('fr-FR')}`:''}</Link></li>)}
  </ul>}
  <h2>Prévu prochainement</h2>{data.planned_next.length===0?<p>Aucune séance prévue dans les prochains jours.</p>:<ul>{data.planned_next.map(s=><li key={s.id}><Link to={`/seances/${s.id}`}>{s.planned_date??s.planned_week_start} {s.planned_time??''}</Link></li>)}</ul>}
  {data.planned_next.length === 0 && data.pending_results.length === 0 ? (
    <section aria-labelledby="flexible-start-title">
      <h2 id="flexible-start-title">Commencer ou reprendre à votre rythme</h2>
      <p>Pas besoin de suivre un programme. Vous pouvez simplement garder une trace de ce que vous avez fait, ou poser une intention pour la semaine, sans choisir de jour ni d’heure.</p>
      <p><Link to="/seances/spontanee">Noter une activité déjà réalisée</Link></p>
      <p><Link to="/semaine?mode=souple">Prévoir une activité sans fixer de date</Link></p>
    </section>
  ) : null}
  {data.latest_new_trend?<section aria-labelledby="trend-home"><h2 id="trend-home">Un constat à regarder</h2><p>{data.latest_new_trend.statement}</p><Link to="/suivi/tendances">Voir sur quoi cela repose</Link></section>:null}
 </section>;
}
