import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getReasonCatalog, getSession, recordSessionResult } from '@myrte/database';
import type { RecordSessionResultInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';

type SessionRow = { id:string; updated_at:string; origin:string; result_status:string|null; planned_date:string|null; planned_time:string|null; activity_type_id:string };
type Reason = { id:number; key:string; label_fr:string };

export function SessionPage() {
  const { user } = useAuth();
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [reasons, setReasons] = useState<Reason[]>([]);
  const [status, setStatus] = useState<'completed_as_planned'|'completed_adapted'|'moved'|'cancelled'>('completed_as_planned');
  const [error, setError] = useState<string|null>(null);
  const [saved, setSaved] = useState(false);
  const [queued, setQueued] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    void Promise.all([getSession(supabase,sessionId),getReasonCatalog(supabase)]).then(([s,r]) => {
      if (s.error) setError(s.error.message); else setSession(s.data as SessionRow);
      if (r.error) setError(r.error.message); else setReasons((r.data ?? []) as Reason[]);
    });
  }, [sessionId]);

  async function onSubmit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    if (status === 'moved') {
      navigate(`/seances/${session.id}/modifier?move=1`);
      return;
    }
    const form=new FormData(event.currentTarget);
    const secondary=form.getAll('secondaryReason').map(Number);
    if (secondary.length > 2) { setError('Choisissez au maximum deux raisons secondaires.'); return; }
    const input: RecordSessionResultInput={
      sessionId:session.id,
      expectedUpdatedAt:session.updated_at,
      resultStatus:status,
      actualStartedAt:status==='cancelled'?undefined:new Date().toISOString(),
      actualDurationMinutes:status==='cancelled'||!form.get('actualDuration')?undefined:Number(form.get('actualDuration')),
      feelingScore:status==='cancelled'||form.get('feeling')===''?undefined:Number(form.get('feeling')),
      primaryReasonId:form.get('primaryReason')?Number(form.get('primaryReason')):undefined,
      secondaryReasonIds:secondary,
      reasonFreeText:String(form.get('reasonFreeText')??'')||undefined,
      adaptation:status==='completed_adapted'?{
        changedDuration:form.get('changedDuration')==='on',
        changedDistance:form.get('changedDistance')==='on',
        changedActivity:form.get('changedActivity')==='on',
        changedTiming:form.get('changedTiming')==='on',
        changedPerceivedIntensity:form.get('changedPerceivedIntensity')==='on',
        changedOther:form.get('changedOther')==='on',
        otherText:String(form.get('adaptationOtherText')??'')||undefined,
      }:undefined,
    };
    if(!navigator.onLine){
      if(!user){setError('Connexion requise pour conserver ce résultat hors ligne.');return;}
      await queueOfflineMutation(user.id,{kind:'record_session_result',payload:input});
      setQueued(true);
      setSaved(false);
      setError(null);
      return;
    }
    const result=await recordSessionResult(supabase,input);
    if(result.error){setError(result.error.message);return;}
    setQueued(false);
    setSaved(true);
    const refreshed=await getSession(supabase,session.id);
    if(!refreshed.error)setSession(refreshed.data as SessionRow);
  }

  if(error)return <p role="alert">{error}</p>;
  if(!session)return <p>Chargement…</p>;
  if(session.result_status)return <section><h1>Séance renseignée</h1><p>Statut : {session.result_status}</p></section>;

  return <section><h1>Comment s’est passée votre séance ?</h1><p>{session.planned_date} {session.planned_time ?? ''}</p>
    {queued?<p role="status">Résultat conservé sur cet appareil. Il sera envoyé au retour de la connexion.</p>:null}
    {saved?<p role="status">Séance enregistrée.</p>:null}
    <form onSubmit={onSubmit}>
      <fieldset><legend>Résultat</legend>
        <label><input type="radio" name="status" value="completed_as_planned" checked={status==='completed_as_planned'} onChange={()=>setStatus('completed_as_planned')} /> Réalisée comme prévu</label><br/>
        <label><input type="radio" name="status" value="completed_adapted" checked={status==='completed_adapted'} onChange={()=>setStatus('completed_adapted')} /> Réalisée avec adaptation</label><br/>
        <label><input type="radio" name="status" value="moved" checked={status==='moved'} onChange={()=>setStatus('moved')} /> Déplacée / reportée</label><br/>
        <label><input type="radio" name="status" value="cancelled" checked={status==='cancelled'} onChange={()=>setStatus('cancelled')} /> Annulée</label>
      </fieldset>
      {status!=='cancelled' && status!=='moved'?<>
        <p><label>Durée réelle (min) <input type="number" min={1} name="actualDuration" /></label></p>
        <p><label>Ressenti après la séance (-5 à +5) <input type="number" min={-5} max={5} name="feeling" /></label></p>
      </>:null}
      {status==='completed_adapted'?<fieldset><legend>Qu’avez-vous adapté ?</legend>
        <label><input type="checkbox" name="changedDuration" /> Durée</label>{' '}
        <label><input type="checkbox" name="changedDistance" /> Distance</label>{' '}
        <label><input type="checkbox" name="changedActivity" /> Activité</label>{' '}
        <label><input type="checkbox" name="changedTiming" /> Moment</label>{' '}
        <label><input type="checkbox" name="changedPerceivedIntensity" /> Intensité ressentie</label>{' '}
        <label><input type="checkbox" name="changedOther" /> Autre</label>
        <p><label>Précision facultative <input name="adaptationOtherText" /></label></p>
      </fieldset>:null}
      {status!=='completed_as_planned' && status!=='moved'?<>
        <p><label>Raison principale <select name="primaryReason" defaultValue=""><option value="">Aucune</option>{reasons.map(r=><option key={r.id} value={r.id}>{r.label_fr}</option>)}</select></label></p>
        <fieldset><legend>Raisons secondaires — maximum 2</legend>{reasons.map(r=><label key={r.id} style={{display:'block'}}><input type="checkbox" name="secondaryReason" value={r.id}/> {r.label_fr}</label>)}</fieldset>
        <p><label>Précision facultative <textarea name="reasonFreeText" rows={2}/></label></p>
        <p><small>Ne saisissez pas d’informations médicales détaillées dans ce champ.</small></p>
      </>:null}
      <button type="submit">{status === 'moved' ? 'Choisir le nouveau moment' : 'Enregistrer'}</button>
      <p><Link to={`/seances/${session.id}/modifier`}>Modifier les détails de la séance</Link></p>
    </form>
  </section>;
}
