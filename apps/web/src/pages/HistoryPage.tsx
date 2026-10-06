import { useEffect,useState } from 'react';
import { getRecentSessions } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Row={id:string;origin:string;result_status:string|null;planned_date:string|null;planned_week_start:string|null;actual_started_at:string|null;created_at:string};
export function HistoryPage(){
 const [rows,setRows]=useState<Row[]>([]);const [error,setError]=useState<string|null>(null);
 useEffect(()=>{void getRecentSessions(supabase,25).then(r=>{if(r.error)setError(r.error.message);else setRows((r.data??[]) as Row[]);});},[]);
 return <section><h1>Historique</h1>{error?<p role="alert">{error}</p>:null}{rows.length===0?<p>Aucune séance enregistrée.</p>:<ul>{rows.map(r=><li key={r.id}>{r.planned_date??r.planned_week_start??r.actual_started_at?.slice(0,10)??r.created_at.slice(0,10)} — {r.result_status??'à renseigner'}</li>)}</ul>}</section>;
}
