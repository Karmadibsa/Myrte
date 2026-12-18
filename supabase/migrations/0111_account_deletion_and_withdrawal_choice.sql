begin;

-- Arbitrage #8 (point A, décidé par Axel) : au retrait de l'étude, la personne choisit
-- entre supprimer ses réponses ou les garder de façon pseudonymisée. Sans réponse
-- sous 30 jours, les réponses sont supprimées. Le retrait reste immédiat.
-- Droit à l'effacement : suppression de compte en libre-service.

alter table private.study_participants
  add column if not exists withdrawal_data_choice text
    check (withdrawal_data_choice in ('delete', 'keep_pseudonymised')),
  add column if not exists withdrawal_data_choice_at timestamptz;

alter table private.study_participants
  drop constraint if exists study_participants_withdrawal_choice_requires_withdrawal;
alter table private.study_participants
  add constraint study_participants_withdrawal_choice_requires_withdrawal
  check (withdrawal_data_choice is null or withdrawn_at is not null);

-- Le retrait ne supprime plus d'office : il arrête les questionnaires et exclut
-- la personne des analyses (les exports ne retiennent que withdrawn_at is null).
create or replace function public.withdraw_from_study()
returns table(
  withdrawn_at timestamptz,
  already_withdrawn boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid:=auth.uid();
  v_participant private.study_participants;
  v_already boolean;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select * into v_participant
  from private.study_participants sp
  where sp.user_id=v_user_id
  for update;

  if not found then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;

  v_already:=v_participant.withdrawn_at is not null;

  if not v_already then
    update private.study_participants
    set withdrawn_at=now(),
        last_seen_on=null,
        pause_started_on=null,
        pause_returned_on=null
    where id=v_participant.id
    returning * into v_participant;
  end if;

  update private.study_actions
  set status='skipped',
      completed_at=null
  where study_participant_id=v_participant.id
    and status in ('upcoming','available');

  return query
  select v_participant.withdrawn_at,v_already;
end;
$$;

revoke all on function public.withdraw_from_study() from public, anon, authenticated;
grant execute on function public.withdraw_from_study() to authenticated;

create or replace function public.get_my_withdrawal_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_p private.study_participants;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  select * into v_p from private.study_participants sp where sp.user_id=v_uid;
  if not found or v_p.withdrawn_at is null then
    return jsonb_build_object('withdrawn',false);
  end if;
  return jsonb_build_object(
    'withdrawn',true,
    'withdrawn_at',v_p.withdrawn_at,
    'choice',v_p.withdrawal_data_choice,
    'choice_at',v_p.withdrawal_data_choice_at,
    'auto_delete_on',(v_p.withdrawn_at+interval '30 days')::date
  );
end;
$$;

revoke all on function public.get_my_withdrawal_status() from public, anon, authenticated;
grant execute on function public.get_my_withdrawal_status() to authenticated;

create or replace function public.choose_study_withdrawal_data(p_choice text)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_p private.study_participants;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_choice is null or p_choice not in ('delete','keep_pseudonymised') then
    raise exception 'invalid_withdrawal_choice' using errcode='22023';
  end if;

  select * into v_p from private.study_participants sp
  where sp.user_id=v_uid for update;
  if not found then
    raise exception 'study_participation_not_found' using errcode='P0002';
  end if;
  if v_p.withdrawn_at is null then
    raise exception 'study_not_withdrawn' using errcode='22023';
  end if;
  -- Une suppression est définitive : on ne peut plus revenir dessus.
  if v_p.withdrawal_data_choice='delete' then
    return jsonb_build_object('choice','delete','choice_at',v_p.withdrawal_data_choice_at);
  end if;

  if p_choice='delete' then
    delete from private.study_questionnaire_responses r where r.study_participant_id=v_p.id;
    delete from private.study_questionnaire_deferrals d where d.study_participant_id=v_p.id;
  end if;

  update private.study_participants
  set withdrawal_data_choice=p_choice,
      withdrawal_data_choice_at=now()
  where id=v_p.id
  returning * into v_p;

  return jsonb_build_object('choice',v_p.withdrawal_data_choice,'choice_at',v_p.withdrawal_data_choice_at);
end;
$$;

revoke all on function public.choose_study_withdrawal_data(text) from public, anon, authenticated;
grant execute on function public.choose_study_withdrawal_data(text) to authenticated;

-- Sans réponse sous 30 jours : option la plus protectrice (suppression). Appelée par le worker.
create or replace function public.purge_unanswered_study_withdrawals()
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_count integer;
begin
  with due as (
    select sp.id from private.study_participants sp
    where sp.withdrawn_at is not null
      and sp.withdrawal_data_choice is null
      and sp.withdrawn_at<=now()-interval '30 days'
    for update
  ), r as (
    delete from private.study_questionnaire_responses q using due where q.study_participant_id=due.id
  ), d as (
    delete from private.study_questionnaire_deferrals q using due where q.study_participant_id=due.id
  )
  update private.study_participants sp
  set withdrawal_data_choice='delete',
      withdrawal_data_choice_at=now()
  from due where sp.id=due.id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.purge_unanswered_study_withdrawals() from public, anon, authenticated;
grant execute on function public.purge_unanswered_study_withdrawals() to service_role;

-- Suppression de compte : effacement immédiat. La confirmation écrite évite l'appel accidentel.
create or replace function public.delete_my_account(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare
  v_uid uuid:=auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if p_confirmation is distinct from 'SUPPRIMER' then
    raise exception 'account_deletion_confirmation_required' using errcode='22023';
  end if;
  if exists (
    select 1 from private.admin_roles ar where ar.user_id=v_uid and ar.active
  ) then
    raise exception 'admin_account_not_self_deletable' using errcode='42501';
  end if;

  -- Données d'étude : supprimées avec le compte (la ligne participant ne doit pas rester orpheline).
  delete from private.study_participants sp where sp.user_id=v_uid;

  insert into private.admin_audit_log(admin_user_id,action_type,target_type,target_id,metadata)
  values (null,'account_deleted','account',null,'{}'::jsonb);

  -- Les tables personnelles cascadent depuis auth.users (profil, séances, objectifs,
  -- abonnements Push, relations, retours, tags).
  delete from auth.users u where u.id=v_uid;

  return jsonb_build_object('deleted',true);
end;
$$;

revoke all on function public.delete_my_account(text) from public, anon, authenticated;
grant execute on function public.delete_my_account(text) to authenticated;

commit;
