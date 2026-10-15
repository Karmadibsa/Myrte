import { useEffect, useMemo, useRef, useState } from 'react';
import { getWeeklyReviews, submitWeeklyReview } from '@myrte/database';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';
import { isUncertainNetworkFailure, saveUncertainSubmissionLocally } from '../offline/network-fallback';

type WeeklyReviewRow = {
  id: string;
  week_start: string;
  updated_at: string;
  helped_or_complicated_text: string | null;
  wants_change: 'yes' | 'no' | 'unsure';
};

function localIsoDate(date: Date) {
  const year=date.getFullYear();
  const month=String(date.getMonth()+1).padStart(2,'0');
  const day=String(date.getDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
}

function currentMonday() {
  const now = new Date();
  const day = now.getDay() || 7;
  const monday = new Date(now);
  monday.setHours(12,0,0,0);
  monday.setDate(now.getDate() - day + 1);
  return localIsoDate(monday);
}

export function WeeklyReviewsPage() {
  const { user } = useAuth();
  const maxWeek=currentMonday();
  const [reviews, setReviews] = useState<WeeklyReviewRow[]>([]);
  const [selectedWeek, setSelectedWeek] = useState(maxWeek);
  const [reflection, setReflection] = useState('');
  const [wantsChange, setWantsChange] = useState<'yes' | 'no' | 'unsure'>('unsure');
  const [error, setError] = useState<string | null>(null);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [saving,setSaving]=useState(false);
  const [fallbackInput,setFallbackInput]=useState<SubmitWeeklyReviewInput|null>(null);
  const selectedWeekRef=useRef(selectedWeek);
  const editRevisionRef=useRef(0);
  const mountedRef=useRef(true);
  const requestVersionRef=useRef(0);

  async function refresh() {
    const requestVersion=++requestVersionRef.current;
    const revisionAtStart=editRevisionRef.current;
    try {
      const result = await getWeeklyReviews(supabase);
      if (!mountedRef.current || requestVersion!==requestVersionRef.current) return;
      if (result.error) {
        setError(publicErrorMessage(result.error, 'weekly_review'));
        return;
      }

      const next=(result.data ?? []) as WeeklyReviewRow[];
      setReviews(next);

      // Never overwrite a week selection or user edits made during this fetch.
      if (revisionAtStart !== editRevisionRef.current) return;
      const current=next.find((review)=>review.week_start===selectedWeekRef.current);
      setReflection(current?.helped_or_complicated_text??'');
      setWantsChange(current?.wants_change??'unsure');
    } catch (cause) {
      if (mountedRef.current && requestVersion===requestVersionRef.current) {
        setError(publicErrorMessage(cause, 'weekly_review'));
      }
    }
  }

  useEffect(() => {
    mountedRef.current=true;
    void refresh();
    return () => {
      mountedRef.current=false;
      requestVersionRef.current+=1;
    };
  }, []);

  const selectedReview=useMemo(
    ()=>reviews.find((review)=>review.week_start===selectedWeek)??null,
    [reviews,selectedWeek],
  );

  function selectWeek(weekStart:string){
    selectedWeekRef.current=weekStart;
    editRevisionRef.current+=1;
    setSelectedWeek(weekStart);
    setError(null);
    setQueuedMessage(null);
    setFallbackInput(null);
    const existing=reviews.find((review)=>review.week_start===weekStart);
    setReflection(existing?.helped_or_complicated_text??'');
    setWantsChange(existing?.wants_change??'unsure');
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(saving||fallbackInput)return;

    // A review identifies a whole ISO week, not an arbitrary calendar date.
    // Parse at local noon to avoid DST and UTC date-shift surprises.
    const selectedDate = new Date(`${selectedWeek}T12:00:00`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(selectedWeek)
      || !Number.isFinite(selectedDate.getTime())
      || localIsoDate(selectedDate) !== selectedWeek
      || selectedDate.getDay() !== 1
    ) {
      setError('Choisissez le lundi de la semaine concernée.');
      return;
    }

    if(selectedWeek>maxWeek){
      setError('Le bilan ne peut pas être enregistré pour une semaine future.');
      return;
    }

    const input: SubmitWeeklyReviewInput = {
      weekStart:selectedWeek,
      helpedOrComplicatedText:reflection,
      wantsChange,
      expectedUpdatedAt:selectedReview?.updated_at ?? null,
      clientRequestId:crypto.randomUUID(),
    };

    setSaving(true);
    setError(null);
    setFallbackInput(null);

    try{
      if (!navigator.onLine) {
        if (!user) {
          setError('Connexion requise pour conserver ce bilan hors ligne.');
          return;
        }
        await queueOfflineMutation(user.id,{kind:'submit_weekly_review',payload:input});
        setQueuedMessage('Bilan conservé sur cet appareil. Il sera envoyé au retour de la connexion.');
        return;
      }

      const result=await submitWeeklyReview(supabase,input);
      if(result.error){
        if(result.error.code==='40001'){
          setError('Ce bilan a été modifié depuis son chargement. Rechargez les bilans avant de choisir quoi conserver.');
        }else{
          if (isUncertainNetworkFailure(result.error)) setFallbackInput(input);
          setError(publicErrorMessage(result.error, 'weekly_review'));
        }
        return;
      }

      const savedReview = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!savedReview || typeof savedReview.id !== 'string') {
        setFallbackInput(input);
        setError('Le serveur n’a pas confirmé ce bilan. Vous pouvez conserver la tentative d’origine sur cet appareil.');
        return;
      }
      setQueuedMessage(null);
      await refresh();
    }catch(cause){
      if (isUncertainNetworkFailure(cause)) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'weekly_review'));
    }finally{
      setSaving(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || saving) return;
    setSaving(true);
    setError(null);
    try {
      await saveUncertainSubmissionLocally(supabase, user.id, {
        kind: 'submit_weekly_review',
        payload: fallbackInput,
      });
      setFallbackInput(null);
      setQueuedMessage('Bilan conservé sur cet appareil. Il sera envoyé au retour de la connexion.');
    } catch (cause) {
      setError(publicErrorMessage(cause, 'weekly_review'));
    } finally {
      setSaving(false);
    }
  }

  return <section>
    <h1>Bilans</h1>
    <form onSubmit={onSubmit} aria-busy={saving}>
      <p><label>Semaine du <input
        type="date"
        name="weekStart"
        value={selectedWeek}
        max={maxWeek}
        onChange={(event)=>selectWeek(event.target.value)}
        required
      /></label></p>
      {selectedReview?<p role="status">Un bilan existe déjà pour cette semaine. Le formulaire affiche sa version actuelle ; l’enregistrement la mettra à jour avec contrôle de conflit.</p>:null}
      <p><label>Qu’est-ce qui vous a aidé ou compliqué la semaine ? <textarea
        name="reflection"
        rows={4}
        maxLength={2000}
        value={reflection}
        onChange={(event)=>{editRevisionRef.current+=1;setFallbackInput(null);setReflection(event.target.value);}}
      /></label></p>
      <fieldset><legend>Souhaitez-vous essayer de changer quelque chose ?</legend>
        <label><input type="radio" name="wantsChange" value="yes" checked={wantsChange==='yes'} onChange={()=>{editRevisionRef.current+=1;setFallbackInput(null);setWantsChange('yes');}} /> Oui</label>{' '}
        <label><input type="radio" name="wantsChange" value="no" checked={wantsChange==='no'} onChange={()=>{editRevisionRef.current+=1;setFallbackInput(null);setWantsChange('no');}} /> Non</label>{' '}
        <label><input type="radio" name="wantsChange" value="unsure" checked={wantsChange==='unsure'} onChange={()=>{editRevisionRef.current+=1;setFallbackInput(null);setWantsChange('unsure');}} /> Je ne sais pas encore</label>
      </fieldset>
      {queuedMessage?<p role="status">{queuedMessage}</p>:null}
      {fallbackInput?<div>
        <p>Le serveur n’a pas confirmé cette tentative. Vous pouvez conserver exactement ce bilan sur cet appareil, sans en générer un nouveau.</p>
        <button type="button" disabled={saving} onClick={() => void saveFailedAttemptLocally()}>
          Conserver cette tentative sur cet appareil
        </button>
      </div>:null}
      {error?<p role="alert">{error}</p>:null}
      <button type="submit" disabled={saving||Boolean(fallbackInput)}>{saving?'Enregistrement…':selectedReview?'Mettre à jour le bilan':'Enregistrer le bilan'}</button>
    </form>
    <h2>Bilans enregistrés</h2>
    {reviews.length===0?<p>Aucun bilan enregistré.</p>:<ul>{reviews.map((review)=><li key={review.id}>
      <button type="button" disabled={saving} onClick={()=>selectWeek(review.week_start)}>
        {review.week_start} — {review.wants_change}
      </button>
    </li>)}</ul>}
  </section>;
}
