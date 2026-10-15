import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  getReasonCatalog,
  getSession,
  getSessionDetail,
  getSystemAndOwnActivityTypes,
  recordSessionResult,
} from '@myrte/database';
import type { RecordSessionResultInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedRpcRow } from '../lib/rpc-confirmation';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';
import { isUncertainNetworkFailure, saveUncertainSubmissionLocally } from '../offline/network-fallback';

type SessionRow = {
  id:string;
  updated_at:string;
  origin:string;
  result_status:string|null;
  planned_date:string|null;
  planned_time:string|null;
  activity_type_id:string;
};

type SessionDetail = {
  session_id:string;
  activity_label:string;
  planned_activity_label:string;
  actual_activity_label:string|null;
  origin:'planned'|'spontaneous';
  result_status:'completed_as_planned'|'completed_adapted'|'completed_spontaneous'|'cancelled'|null;
  display_date:string;
  planned_date:string|null;
  planned_time:string|null;
  planned_week_start:string|null;
  planned_duration_minutes:number|null;
  planned_distance_meters:number|null;
  actual_duration_minutes:number|null;
  actual_distance_meters:number|null;
  feeling_score:number|null;
  was_moved:boolean;
  intention_note:string|null;
  primary_reason_label:string|null;
  reason_free_text:string|null;
  secondary_reason_labels:string[];
  adaptation_labels:string[];
  adaptation_other_text:string|null;
  result_recorded_at:string|null;
};

type Reason = { id:number; key:string; label_fr:string };
type Activity = { id:string; label:string };

const resultLabels:Record<Exclude<SessionDetail['result_status'],null>,string>={
  completed_as_planned:'Réalisée comme prévu',
  completed_adapted:'Réalisée avec adaptation',
  completed_spontaneous:'Réalisée spontanément',
  cancelled:'Annulée',
};

function distanceLabel(meters:number|null){
  if(meters===null)return null;
  return `${(meters/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})} km`;
}

export function SessionPage() {
  const { user } = useAuth();
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session,setSession]=useState<SessionRow|null>(null);
  const [detail,setDetail]=useState<SessionDetail|null>(null);
  const [reasons,setReasons]=useState<Reason[]>([]);
  const [activities,setActivities]=useState<Activity[]>([]);
  const [changedActivity,setChangedActivity]=useState(false);
  const [status,setStatus]=useState<'completed_as_planned'|'completed_adapted'|'moved'|'cancelled'>('completed_as_planned');
  const [error,setError]=useState<string|null>(null);
  const [saved,setSaved]=useState(false);
  const [queued,setQueued]=useState(false);
  const [fallbackInput,setFallbackInput]=useState<RecordSessionResultInput|null>(null);
  const [resultRequestId,setResultRequestId]=useState(()=>crypto.randomUUID());
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);

  async function load(){
    if(!sessionId)return;
    setLoading(true);
    setError(null);
    try{
      const sessionResult=await getSession(supabase,sessionId);
      if(sessionResult.error){
        setError(publicErrorMessage(sessionResult.error, 'session'));
        return;
      }

      const row=sessionResult.data as SessionRow;
      setSession(row);

      if(row.result_status){
        const detailResult=await getSessionDetail(supabase,sessionId);
        if(detailResult.error){
          setError(publicErrorMessage(detailResult.error, 'session'));
          return;
        }
        setDetail((((detailResult.data??[]) as SessionDetail[])[0])??null);
        setReasons([]);
        setActivities([]);
      }else{
        setDetail(null);
        const [reasonResult,activityResult]=await Promise.all([
          getReasonCatalog(supabase),
          getSystemAndOwnActivityTypes(supabase),
        ]);
        if(reasonResult.error)setError(publicErrorMessage(reasonResult.error, 'session'));
        else setReasons((reasonResult.data??[]) as Reason[]);
        if(activityResult.error)setError(publicErrorMessage(activityResult.error, 'session'));
        else setActivities((activityResult.data??[]) as Activity[]);
      }
    }catch(cause){
      setError(publicErrorMessage(cause, 'session'));
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{
    setResultRequestId(crypto.randomUUID());
    setFallbackInput(null);
    setQueued(false);
    void load();
  },[sessionId]);

  async function onSubmit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!session||busy||queued||fallbackInput)return;

    if(status==='moved'){
      navigate(`/seances/${session.id}/modifier?move=1`);
      return;
    }

    const form=new FormData(event.currentTarget);
    const secondary=form.getAll('secondaryReason').map(Number);
    if(secondary.length>2){
      setError('Choisissez au maximum deux raisons secondaires.');
      return;
    }

    const input:RecordSessionResultInput={
      sessionId:session.id,
      expectedUpdatedAt:session.updated_at,
      clientRequestId:resultRequestId,
      resultStatus:status,
      actualStartedAt:undefined,
      actualDurationMinutes:status==='cancelled'||!form.get('actualDuration')?undefined:Number(form.get('actualDuration')),
      actualDistanceMeters:status==='cancelled'||!form.get('actualDistance')?undefined:Number(form.get('actualDistance')),
      actualActivityTypeId:status==='completed_adapted'&&form.get('changedActivity')==='on'&&form.get('actualActivityTypeId')
        ?String(form.get('actualActivityTypeId'))
        :undefined,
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

    setBusy(true);
    setError(null);
    setFallbackInput(null);

    try{
      if(!navigator.onLine){
        if(!user){
          setError('Connexion requise pour conserver ce résultat hors ligne.');
          return;
        }
        await queueOfflineMutation(user.id,{kind:'record_session_result',payload:input});
        setQueued(true);
        setSaved(false);
        return;
      }

      const result=await recordSessionResult(supabase,input);
      if(result.error){
        if(result.error.code==='40001')setError('Cette séance a changé depuis son chargement. Rechargez-la avant de renseigner le résultat.');
        else {
          if (isUncertainNetworkFailure(result.error)) setFallbackInput(input);
          setError(publicErrorMessage(result.error, 'session'));
        }
        return;
      }

      const savedResult = confirmedRpcRow(result.data);
      if (!savedResult || savedResult.id !== session.id) {
        setFallbackInput(input);
        setError('Le serveur n’a pas confirmé ce résultat. La tentative d’origine peut être conservée sur cet appareil.');
        return;
      }
      setQueued(false);
      setSaved(true);
      setResultRequestId(crypto.randomUUID());
      await load();
    }catch(cause){
      if (isUncertainNetworkFailure(cause)) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'session'));
    }finally{
      setBusy(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || busy) return;
    setBusy(true);
    setError(null);
    try {
      await saveUncertainSubmissionLocally(supabase, user.id, {
        kind: 'record_session_result',
        payload: fallbackInput,
      });
      setFallbackInput(null);
      setQueued(true);
      setSaved(false);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setBusy(false);
    }
  }

  if(loading)return <p role="status">Chargement de la séance…</p>;
  if(error&&!session)return <p role="alert">{error}</p>;
  if(!session)return <p role="alert">Séance introuvable.</p>;

  if(session.result_status&&detail){
    const plannedDistance=distanceLabel(detail.planned_distance_meters);
    const actualDistance=distanceLabel(detail.actual_distance_meters);
    return <section aria-labelledby="session-detail-title">
      <h1 id="session-detail-title">{detail.activity_label}</h1>
      {error?<p role="alert">{error}</p>:null}
      <p>{new Date(`${detail.display_date}T12:00:00`).toLocaleDateString('fr-FR')} — {detail.result_status?resultLabels[detail.result_status]:'Résultat non renseigné'}</p>
      {detail.was_moved?<p>Cette séance a été déplacée ou replanifiée avant son résultat.</p>:null}

      {detail.origin==='planned'?<>
        <h2>Repères prévus</h2>
        <dl>
          <dt>Activité</dt><dd>{detail.planned_activity_label}</dd>
          <dt>Date</dt><dd>{detail.planned_date??detail.planned_week_start??'Non précisée'}</dd>
          <dt>Heure</dt><dd>{detail.planned_time?.slice(0,5)??'Non précisée'}</dd>
          <dt>Durée</dt><dd>{detail.planned_duration_minutes!==null?`${detail.planned_duration_minutes} min`:'Non précisée'}</dd>
          <dt>Distance</dt><dd>{plannedDistance??'Non précisée'}</dd>
        </dl>
        {detail.intention_note?<p>Intention : {detail.intention_note}</p>:null}
      </>:<p>Activité spontanée, non planifiée auparavant.</p>}

      {detail.result_status!=='cancelled'?<section aria-labelledby="actual-title">
        <h2 id="actual-title">Après la séance</h2>
        <dl>
          <dt>Activité pratiquée</dt><dd>{detail.actual_activity_label??detail.planned_activity_label}</dd>
          <dt>Durée renseignée</dt><dd>{detail.actual_duration_minutes!==null?`${detail.actual_duration_minutes} min`:'Non renseignée'}</dd>
          <dt>Distance renseignée</dt><dd>{actualDistance??'Non renseignée'}</dd>
          <dt>Ressenti</dt><dd>{detail.feeling_score!==null?detail.feeling_score:'Non renseigné'}</dd>
        </dl>
      </section>:null}

      {detail.primary_reason_label||detail.secondary_reason_labels.length>0||detail.reason_free_text?<section aria-labelledby="reasons-title">
        <h2 id="reasons-title">Raisons renseignées</h2>
        {detail.primary_reason_label?<p>Principale : {detail.primary_reason_label}</p>:null}
        {detail.secondary_reason_labels.length>0?<p>Secondaires : {detail.secondary_reason_labels.join(', ')}</p>:null}
        {detail.reason_free_text?<p>Précision : {detail.reason_free_text}</p>:null}
      </section>:null}

      {detail.adaptation_labels.length>0?<section aria-labelledby="adaptations-title">
        <h2 id="adaptations-title">Adaptations renseignées</h2>
        <p>{detail.adaptation_labels.join(', ')}</p>
        {detail.adaptation_other_text?<p>Précision : {detail.adaptation_other_text}</p>:null}
      </section>:null}

      <p><Link to="/suivi/historique">Retour à l’historique</Link></p>
    </section>;
  }

  return <section>
    <h1>Comment s’est passée votre séance ?</h1>
    <p>{session.planned_date} {session.planned_time??''}</p>
    {queued?<p role="status">Résultat conservé sur cet appareil. Il sera envoyé au retour de la connexion.</p>:null}
    {fallbackInput ? <div>
      <p>Le résultat n’a pas été confirmé par le serveur. Il peut déjà avoir été traité. Vous pouvez sauvegarder localement cette tentative d’origine pour une synchronisation ultérieure, sans créer une nouvelle demande.</p>
      <button type="button" disabled={busy} onClick={() => void saveFailedAttemptLocally()}>
        Conserver cette tentative sur cet appareil
      </button>
    </div> : null}
    {saved?<p role="status">Séance enregistrée.</p>:null}
    {error?<p role="alert">{error}</p>:null}

    <form onSubmit={onSubmit} onChange={() => {
      if (fallbackInput) {
        setFallbackInput(null);
        setResultRequestId(crypto.randomUUID());
      }
    }} aria-busy={busy}>
      <fieldset><legend>Résultat</legend>
        <label><input type="radio" name="status" value="completed_as_planned" checked={status==='completed_as_planned'} disabled={busy} onChange={()=>setStatus('completed_as_planned')} /> Réalisée comme prévu</label><br/>
        <label><input type="radio" name="status" value="completed_adapted" checked={status==='completed_adapted'} disabled={busy} onChange={()=>setStatus('completed_adapted')} /> Réalisée avec adaptation</label><br/>
        <label><input type="radio" name="status" value="moved" checked={status==='moved'} disabled={busy} onChange={()=>setStatus('moved')} /> Déplacée / reportée</label><br/>
        <label><input type="radio" name="status" value="cancelled" checked={status==='cancelled'} disabled={busy} onChange={()=>setStatus('cancelled')} /> Annulée</label>
      </fieldset>

      {status!=='cancelled'&&status!=='moved'?<>
        <p><label>Durée réelle (min) <input type="number" min={1} max={10080} name="actualDuration" disabled={busy}/></label></p>
        <p><label>Distance réelle (m) <input type="number" min={1} max={10000000} name="actualDistance" disabled={busy}/></label></p>
        <p><label>Ressenti après la séance (-5 à +5) <input type="number" min={-5} max={5} name="feeling" disabled={busy}/></label></p>
      </>:null}

      {status==='completed_adapted'?<fieldset><legend>Qu’avez-vous adapté ?</legend>
        <label><input type="checkbox" name="changedDuration" disabled={busy}/> Durée</label>{' '}
        <label><input type="checkbox" name="changedDistance" disabled={busy}/> Distance</label>{' '}
        <label><input
          type="checkbox"
          name="changedActivity"
          checked={changedActivity}
          disabled={busy}
          onChange={(event)=>setChangedActivity(event.target.checked)}
        /> Activité</label>{' '}
        <label><input type="checkbox" name="changedTiming" disabled={busy}/> Moment</label>{' '}
        <label><input type="checkbox" name="changedPerceivedIntensity" disabled={busy}/> Intensité ressentie</label>{' '}
        <label><input type="checkbox" name="changedOther" disabled={busy}/> Autre</label>
        {changedActivity?<p><label>Activité réellement pratiquée <select name="actualActivityTypeId" defaultValue="" disabled={busy}>
          <option value="">Non précisée</option>
          {activities.map(activity=><option key={activity.id} value={activity.id}>{activity.label}</option>)}
        </select></label></p>:null}
        <p><label>Précision facultative <input name="adaptationOtherText" maxLength={280} disabled={busy}/></label></p>
      </fieldset>:null}

      {status!=='completed_as_planned'&&status!=='moved'?<>
        <p><label>Raison principale <select name="primaryReason" defaultValue="" disabled={busy}><option value="">Aucune</option>{reasons.map(reason=><option key={reason.id} value={reason.id}>{reason.label_fr}</option>)}</select></label></p>
        <fieldset><legend>Raisons secondaires — maximum 2</legend>{reasons.map(reason=><label key={reason.id} style={{display:'block'}}><input type="checkbox" name="secondaryReason" value={reason.id} disabled={busy}/> {reason.label_fr}</label>)}</fieldset>
        <p><label>Précision facultative <textarea name="reasonFreeText" rows={2} maxLength={280} disabled={busy}/></label></p>
        <p><small>Ne saisissez pas d’informations médicales détaillées dans ce champ.</small></p>
      </>:null}

      <button type="submit" disabled={busy||queued||Boolean(fallbackInput)}>{queued?'Résultat en attente de synchronisation':busy?'Enregistrement…':status==='moved'?'Choisir le nouveau moment':'Enregistrer'}</button>
      <p><Link to={`/seances/${session.id}/modifier`}>Modifier les détails de la séance</Link></p>
    </form>
  </section>;
}
