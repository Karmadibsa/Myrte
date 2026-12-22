begin;

-- Suppressions automatiques annoncées par la politique de confidentialité et le registre.
--  1. Jour de dernière activité de chaque compte (la déconnexion efface la session,
--     donc auth.sessions ne suffit pas).
--  2. Comptes inactifs : e-mail d'avertissement à 11 mois, suppression à 12 mois, et
--     jamais moins de 30 jours après un avertissement réellement envoyé.
--  3. Données de l'étude : supprimées à la première des deux échéances (6 mois après la
--     soutenance, 12 mois après la fin de la collecte).
--  4. Essai à blanc : private.preview_scheduled_deletions() compte sans rien modifier.
--  5. Planification quotidienne.

-- ---------------------------------------------------------------------------
-- 1. Dernière activité
-- ---------------------------------------------------------------------------
-- Un seul jour par compte, remplacé à chaque visite : pas d'historique des visites.
create table private.account_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_active_on date not null,
  warning_queued_at timestamptz,
  warning_sent_at timestamptz
);
alter table private.account_activity enable row level security;
revoke all on table private.account_activity from public, anon, authenticated;

create function private.touch_account_activity(p_user_id uuid)
returns void
language sql
security definer
set search_path = private, pg_catalog
as $$
  insert into private.account_activity as a (user_id,last_active_on)
  values (p_user_id,current_date)
  on conflict (user_id) do update
  set last_active_on=excluded.last_active_on,
      warning_queued_at=null,
      warning_sent_at=null
  where a.last_active_on<excluded.last_active_on or a.warning_queued_at is not null;
$$;
revoke all on function private.touch_account_activity(uuid) from public, anon, authenticated;

-- Le signal le plus récent gagne. Le jour noté compte jusqu'à minuit, donc toujours en
-- faveur de la personne.
create function private.account_last_activity(p_user_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = private, auth, pg_catalog
as $$
  select greatest(
    u.created_at,
    u.last_sign_in_at,
    (select (a.last_active_on+1)::timestamptz
     from private.account_activity a where a.user_id=u.id),
    (select max(greatest(s.created_at,s.updated_at,s.refreshed_at at time zone 'utc'))
     from auth.sessions s where s.user_id=u.id)
  )
  from auth.users u where u.id=p_user_id;
$$;
revoke all on function private.account_last_activity(uuid) from public, anon, authenticated;

-- L'appli appelle cette fonction à chaque ouverture, étude ou non (StudyGate) : elle
-- note le jour. Le reste du corps est celui de 0104.
create or replace function public.get_my_study_overview()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_uid uuid:=auth.uid();
  v_today date:=private.study_today();
  v_settings private.study_settings;
  v_participant private.study_participants;
  v_enrollment text;
  v_due jsonb;
  v_deferral date;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  perform private.touch_account_activity(v_uid);
  select * into v_settings from private.study_settings;
  select * into v_participant from private.study_participants sp
  where sp.user_id=v_uid for update;

  if not found then
    v_enrollment:=case
      when not v_settings.enrollment_open or v_today>v_settings.enrollment_closes_on then 'closed'
      when (select count(*) from private.study_participants sp where sp.withdrawn_at is null)
        >=v_settings.max_participants then 'full'
      else 'open' end;
    return jsonb_build_object(
      'enrollment',v_enrollment,'notice_version',v_settings.notice_version,
      'participating',false,'withdrawn',false,
      'due',null,'completed','[]'::jsonb,'targets',null
    );
  end if;

  if v_participant.withdrawn_at is not null then
    return jsonb_build_object(
      'enrollment','closed','notice_version',v_settings.notice_version,
      'participating',false,'withdrawn',true,
      'due',null,'completed','[]'::jsonb,'targets',null
    );
  end if;

  if v_participant.last_seen_on is distinct from v_today then
    update private.study_participants sp
    set pause_started_on=case when v_today-sp.last_seen_on>=14
          then sp.last_seen_on else sp.pause_started_on end,
        pause_returned_on=case when v_today-sp.last_seen_on>=14
          then v_today else sp.pause_returned_on end,
        last_seen_on=v_today
    where sp.id=v_participant.id
    returning * into v_participant;
  end if;

  v_due:=private.study_due_questionnaire(v_participant,v_today);
  if v_due is not null then
    select d.deferred_until into v_deferral
    from private.study_questionnaire_deferrals d
    where d.study_participant_id=v_participant.id and d.milestone=v_due->>'milestone';
    v_due:=v_due||jsonb_build_object(
      'can_defer',v_deferral is null and v_due->>'kind'<>'initial'
        and (v_due->>'available_until')::date>v_today,
      'deferred',coalesce(v_deferral>v_today,false)
    );
  end if;

  return jsonb_build_object(
    'enrollment','closed','notice_version',v_settings.notice_version,
    'participating',true,'withdrawn',false,
    'due',v_due,
    'completed',coalesce((
      select jsonb_agg(jsonb_build_object(
        'milestone',r.milestone,'kind',r.kind,'submitted_at',r.submitted_at
      ) order by r.submitted_at)
      from private.study_questionnaire_responses r
      where r.study_participant_id=v_participant.id
    ),'[]'::jsonb),
    'targets',private.study_targets(v_uid)
  );
end;
$$;
revoke all on function public.get_my_study_overview() from public, anon, authenticated;
grant execute on function public.get_my_study_overview() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Comptes inactifs
-- ---------------------------------------------------------------------------
alter table private.email_outbox drop constraint email_outbox_kind_check;
alter table private.email_outbox add constraint email_outbox_kind_check
  check (kind in ('circle_invite','study_milestone','feedback_admin','waitlist_open',
                  'inactivity_warning'));

-- État de chaque compte. L'essai à blanc et la suppression lisent cette même fonction :
-- ce que l'essai compte est exactement ce que la suppression ferait.
--   to_warn : 11 mois sans activité, avertissement à envoyer (ou à renvoyer après 7 jours
--             si l'envoi a échoué) ;
--   waiting : averti, ou avertissement en cours d'envoi, délai non écoulé ;
--   due     : 12 mois sans activité et averti depuis au moins 30 jours.
create function private.inactive_accounts()
returns table(user_id uuid, last_activity timestamptz, state text)
language sql
stable
security definer
set search_path = private, auth, pg_catalog
as $$
  select x.id,x.last_activity,
    case
      when x.warned_at is null
        and (x.queued_at is null or x.queued_at<now()-interval '7 days')
        and not x.in_queue then 'to_warn'
      when x.warned_at<=now()-interval '30 days'
        and x.last_activity<=now()-interval '12 months' then 'due'
      else 'waiting'
    end
  from (
    select u.id,la.last_activity,
      -- Un avertissement antérieur à une visite ne vaut plus.
      case when a.warning_sent_at>=la.last_activity then a.warning_sent_at end as warned_at,
      case when a.warning_queued_at>=la.last_activity then a.warning_queued_at end as queued_at,
      exists (
        select 1 from private.email_outbox o
        where o.user_id=u.id and o.kind='inactivity_warning' and o.status in ('pending','sending')
      ) as in_queue
    from auth.users u
    cross join lateral (select private.account_last_activity(u.id) as last_activity) la
    left join private.account_activity a on a.user_id=u.id
    where la.last_activity<=now()-interval '11 months'
      and not exists (
        select 1 from private.admin_roles ar where ar.user_id=u.id and ar.active
      )
  ) x;
$$;
revoke all on function private.inactive_accounts() from public, anon, authenticated;

create function private.process_inactive_accounts()
returns jsonb
language plpgsql
security definer
set search_path = private, auth, pg_catalog
as $$
declare
  v_id uuid;
  v_warned integer;
  v_deleted integer:=0;
  v_failed integer:=0;
begin
  -- Garde l'activité des sessions avant qu'une déconnexion ne l'efface.
  insert into private.account_activity as a (user_id,last_active_on)
  select u.id,greatest(
    u.created_at,u.last_sign_in_at,
    (select max(greatest(s.created_at,s.updated_at,s.refreshed_at at time zone 'utc'))
     from auth.sessions s where s.user_id=u.id)
  )::date
  from auth.users u
  where u.created_at is not null
  on conflict (user_id) do update
  set last_active_on=excluded.last_active_on
  where a.last_active_on<excluded.last_active_on;

  -- Seul un envoi accepté par le service d'e-mail vaut avertissement.
  update private.account_activity a
  set warning_sent_at=o.sent_at
  from private.email_outbox o
  where o.user_id=a.user_id and o.kind='inactivity_warning' and o.status='sent'
    and o.created_at>=a.warning_queued_at
    and a.warning_sent_at is null;

  with queued as (
    update private.account_activity a
    set warning_queued_at=now(),warning_sent_at=null
    from private.inactive_accounts() i
    where i.user_id=a.user_id and i.state='to_warn'
    returning a.user_id,i.last_activity
  )
  insert into private.email_outbox(kind,user_id,payload,idempotency_key)
  select 'inactivity_warning',q.user_id,
    jsonb_build_object('delete_on',
      greatest(q.last_activity+interval '12 months',now()+interval '31 days')::date),
    'inactivity:'||q.user_id::text||':'||current_date::text
  from queued q
  on conflict (idempotency_key) do nothing;
  get diagnostics v_warned = row_count;

  for v_id in select i.user_id from private.inactive_accounts() i where i.state='due' loop
    -- Un compte en erreur ne bloque pas les autres.
    begin
      -- Une connexion simultanée attend ce verrou ; on relit donc l'état après l'avoir pris.
      perform 1 from auth.users u where u.id=v_id for update;
      if not exists (
        select 1 from private.inactive_accounts() i where i.user_id=v_id and i.state='due'
      ) then
        continue;
      end if;

      -- Étude : les durées sont dissociées. Les réponses restent sous leur code jusqu'à
      -- l'échéance de l'étude, sans textes libres ni lien avec le compte supprimé. Une
      -- personne retirée qui n'a pas choisi de les garder ne laisse rien.
      delete from private.study_participants sp
      where sp.user_id=v_id and sp.withdrawn_at is not null
        and sp.withdrawal_data_choice is distinct from 'keep_pseudonymised';
      perform private.strip_study_free_text(sp.id)
      from private.study_participants sp where sp.user_id=v_id;

      insert into private.admin_audit_log(admin_user_id,action_type,target_type,target_id,metadata)
      values (null,'account_deleted','account',null,'{"reason":"inactivity"}'::jsonb);
      delete from auth.users u where u.id=v_id;
      v_deleted:=v_deleted+1;
    exception when others then
      v_failed:=v_failed+1;
      raise warning 'suppression d''un compte inactif impossible (%)', sqlstate;
    end;
  end loop;

  return jsonb_build_object('warned',v_warned,'deleted',v_deleted,'failed',v_failed);
end;
$$;
revoke all on function private.process_inactive_accounts() from public, anon, authenticated;

-- Corps de 0112, avec l'avertissement : adresse lue au moment de l'envoi, et message
-- annulé si la personne est revenue entre-temps.
create or replace function public.claim_email_outbox(p_limit integer default 20)
returns table(
  email_id uuid,
  claim_token uuid,
  kind text,
  recipient text,
  payload jsonb
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if p_limit is null or p_limit<1 or p_limit>100 then
    raise exception 'invalid_limit' using errcode='22023';
  end if;

  -- Un jalon n'est plus utile si la personne s'est retirée ou a répondu entre-temps.
  update private.email_outbox o
  set status='cancelled',to_email=null,payload='{}'::jsonb
  where o.status='pending' and o.kind='study_milestone'
    and not exists (
      select 1 from private.study_participants sp
      where sp.user_id=o.user_id and sp.withdrawn_at is null and sp.research_data_allowed
        and not exists (
          select 1 from private.study_questionnaire_responses r
          where r.study_participant_id=sp.id and r.milestone=o.payload->>'milestone'
        )
    );

  update private.email_outbox o
  set status='cancelled',to_email=null,payload='{}'::jsonb
  where o.status='pending' and o.kind='inactivity_warning'
    and private.account_last_activity(o.user_id)>now()-interval '11 months';

  return query
  with due as (
    select o.id from private.email_outbox o
    where (o.status='pending' and o.not_before<=now())
       or (o.status='sending' and o.claimed_at<now()-interval '10 minutes')
    order by o.created_at
    limit p_limit
    for update skip locked
  ), upd as (
    update private.email_outbox o
    set status='sending',claim_token=gen_random_uuid(),claimed_at=now()
    from due where o.id=due.id
    returning o.*
  )
  select u.id,u.claim_token,u.kind,
    case when u.kind in ('study_milestone','inactivity_warning')
      then (select au.email::text from auth.users au where au.id=u.user_id)
      else u.to_email end,
    u.payload
  from upd u;
end;
$$;
revoke all on function public.claim_email_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_email_outbox(integer) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Données de l'étude à l'échéance
-- ---------------------------------------------------------------------------
-- La soutenance est prévue en septembre 2027, sans jour connu. Le 1er septembre garantit
-- que « 6 mois après » n'est jamais dépassé ; à corriger dès que la date est fixée.
alter table private.study_settings
  add column defense_on date not null default date '2027-09-01';

create function private.study_data_deadline()
returns date
language sql
stable
security definer
set search_path = private, pg_catalog
as $$
  select least(s.defense_on+interval '6 months',s.collection_ends_on+interval '12 months')::date
  from private.study_settings s;
$$;
revoke all on function private.study_data_deadline() from public, anon, authenticated;

-- Même principe : l'essai à blanc et la suppression partagent cette condition. Tant que la
-- collecte n'est pas finie, rien ne part, même si une date de soutenance est mal saisie.
create function private.study_data_is_due()
returns boolean
language sql
stable
security definer
set search_path = private, pg_catalog
as $$
  select coalesce((
    select private.study_today()>=private.study_data_deadline()
      and private.study_today()>s.collection_ends_on
    from private.study_settings s
  ),false);
$$;
revoke all on function private.study_data_is_due() from public, anon, authenticated;

create function private.purge_expired_study_data()
returns integer
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  v_deleted integer;
begin
  if not private.study_data_is_due() then
    return 0;
  end if;
  -- Réponses, reports, événements et actions suivent en cascade. Les comptes et les
  -- séances ne sont pas touchés : ils ont leur propre durée.
  delete from private.study_participants;
  get diagnostics v_deleted = row_count;
  delete from private.study_event_log;
  if v_deleted>0 then
    insert into private.admin_audit_log(admin_user_id,action_type,target_type,target_id,metadata)
    values (null,'study_data_purged','study',null,jsonb_build_object('participants',v_deleted));
  end if;
  return v_deleted;
end;
$$;
revoke all on function private.purge_expired_study_data() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Essai à blanc
-- ---------------------------------------------------------------------------
-- STABLE : PostgreSQL refuse toute écriture dans cette fonction. Elle ne renvoie que des
-- nombres et une date, à lire dans l'éditeur SQL avant et après la mise en service.
create function private.preview_scheduled_deletions()
returns jsonb
language sql
stable
security definer
set search_path = private, auth, pg_catalog
as $$
  select jsonb_build_object(
    'accounts_total',(select count(*) from auth.users),
    'accounts_to_warn',(select count(*) from private.inactive_accounts() i where i.state='to_warn'),
    'accounts_waiting',(select count(*) from private.inactive_accounts() i where i.state='waiting'),
    'accounts_to_delete',(select count(*) from private.inactive_accounts() i where i.state='due'),
    -- Doit rester à 0 : sinon les e-mails ne partent pas et la promesse n'est pas tenue.
    'accounts_overdue_without_warning',(
      select count(*) from private.inactive_accounts() i
      left join private.account_activity a on a.user_id=i.user_id
      where i.last_activity<=now()-interval '12 months'
        and (a.warning_sent_at is null or a.warning_sent_at<i.last_activity)
    ),
    'study_deadline',private.study_data_deadline(),
    'study_participants_total',(select count(*) from private.study_participants),
    'study_participants_to_delete',case when private.study_data_is_due()
      then (select count(*) from private.study_participants) else 0 end
  );
$$;
revoke all on function private.preview_scheduled_deletions() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Export personnel : le jour de dernière activité y figure (corps de 0137)
-- ---------------------------------------------------------------------------
create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_user_id uuid := auth.uid();
  v_payload jsonb;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;

  select jsonb_build_object(
    'export_version','myrte-user-export-v5',
    'generated_at',now(),

    'profile',(
      select to_jsonb(p)
      from public.profiles p
      where p.user_id=v_user_id
    ),

    'practice_profile',(
      select to_jsonb(pp)
      from public.practice_profiles pp
      where pp.user_id=v_user_id
    ),

    'practice_profile_changes',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.changed_at)
      from public.practice_profile_changes x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'activity_preferences',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.sort_order)
      from public.user_activity_preferences x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'sessions',coalesce((
      select jsonb_agg(
        (
          to_jsonb(x)
          - 'client_request_id'
          - 'result_client_request_id'
          - 'result_request_fingerprint'
        )
        order by x.created_at
      )
      from public.sessions x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'session_planning_events',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.occurred_at)
      from public.session_planning_events x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'session_result_reasons',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_result_reasons x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'planning_event_reasons',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.planning_event_reasons x
      join public.session_planning_events e on e.id=x.planning_event_id
      where e.user_id=v_user_id
    ),'[]'::jsonb),

    'session_adaptations',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_adaptations x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'session_feelings',coalesce((
      select jsonb_agg(to_jsonb(x))
      from public.session_feelings x
      join public.sessions s on s.id=x.session_id
      where s.user_id=v_user_id
    ),'[]'::jsonb),

    'weekly_reviews',coalesce((
      select jsonb_agg(
        (to_jsonb(x) - 'last_client_request_id')
        order by x.week_start
      )
      from public.weekly_reviews x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'weekly_adjustments',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.applied_at)
      from public.weekly_adjustments x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'trends',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.generated_at)
      from public.trends x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'trend_evidence',coalesce((
      select jsonb_agg(to_jsonb(e))
      from public.trend_evidence e
      join public.trends t on t.id=e.trend_id
      where t.user_id=v_user_id
    ),'[]'::jsonb),

    'friendships',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'friendship_id',f.id,
          'direction',case
            when f.requester_user_id=v_user_id then 'outgoing'
            else 'incoming'
          end,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'status',f.status,
          'created_at',f.created_at,
          'responded_at',f.responded_at,
          'ended_at',f.ended_at,
          'updated_at',f.updated_at
        )
        order by f.created_at
      )
      from public.friendships f
      join public.profiles p
        on p.user_id=case
          when f.requester_user_id=v_user_id then f.addressee_user_id
          else f.requester_user_id
        end
      where v_user_id in(f.requester_user_id,f.addressee_user_id)
    ),'[]'::jsonb),

    'close_friend_flags',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'enabled',x.enabled,
          'updated_at',x.updated_at
        )
      )
      from public.close_friend_flags x
      join public.profiles p on p.user_id=x.friend_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'blocked_users',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'blocked_at',x.created_at
        )
        order by x.created_at
      )
      from public.user_blocks x
      join public.profiles p on p.user_id=x.blocked_user_id
      where x.blocker_user_id=v_user_id
    ),'[]'::jsonb),

    'sharing_presets',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'audience',x.audience,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.sharing_presets x
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'sharing_person_overrides',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.sharing_person_overrides x
      join public.profiles p on p.user_id=x.viewer_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'session_sharing_overrides',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'session_id',x.session_id,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'permission_key',x.permission_key,
          'allowed',x.allowed,
          'updated_at',x.updated_at
        )
      )
      from public.session_sharing_overrides x
      join public.profiles p on p.user_id=x.viewer_user_id
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'encouragements',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'encouragement_id',x.id,
          'direction',case
            when x.sender_user_id=v_user_id then 'sent'
            else 'received'
          end,
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'session_id',x.session_id,
          'reaction_key',x.quick_reaction_key,
          'created_at',x.created_at,
          'read_at',x.read_at
        )
        order by x.created_at
      )
      from public.encouragements x
      join public.profiles p
        on p.user_id=case
          when x.sender_user_id=v_user_id then x.recipient_user_id
          else x.sender_user_id
        end
      where v_user_id in(x.sender_user_id,x.recipient_user_id)
    ),'[]'::jsonb),

    'support_requests_sent',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'support_request_id',sr.id,
          'created_at',sr.created_at,
          'closed_at',sr.closed_at,
          'recipients',coalesce((
            select jsonb_agg(
              jsonb_build_object(
                'peer_display_name',p.display_name,
                'peer_social_handle',p.social_handle,
                'response_reaction_key',rr.response_reaction_key,
                'responded_at',rr.responded_at
              )
            )
            from public.support_request_recipients rr
            join public.profiles p on p.user_id=rr.recipient_user_id
            where rr.support_request_id=sr.id
          ),'[]'::jsonb)
        )
        order by sr.created_at
      )
      from public.support_requests sr
      where sr.requester_user_id=v_user_id
    ),'[]'::jsonb),

    'support_requests_received',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'support_request_id',sr.id,
          'requester_display_name',p.display_name,
          'requester_social_handle',p.social_handle,
          'created_at',sr.created_at,
          'closed_at',sr.closed_at,
          'response_reaction_key',rr.response_reaction_key,
          'responded_at',rr.responded_at
        )
        order by sr.created_at
      )
      from public.support_request_recipients rr
      join public.support_requests sr on sr.id=rr.support_request_id
      join public.profiles p on p.user_id=sr.requester_user_id
      where rr.recipient_user_id=v_user_id
    ),'[]'::jsonb),

    'notification_preferences',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'category',x.category,
          'enabled',x.enabled,
          'quiet_hours_start',x.quiet_hours_start,
          'quiet_hours_end',x.quiet_hours_end,
          'updated_at',x.updated_at
        )
      )
      from public.notification_preferences x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'notification_person_preferences',coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'peer_display_name',p.display_name,
          'peer_social_handle',p.social_handle,
          'category',x.category,
          'enabled',x.enabled,
          'updated_at',x.updated_at
        )
      )
      from public.notification_person_preferences x
      join public.profiles p on p.user_id=x.source_user_id
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'study',(
      select jsonb_build_object(
        'participant',to_jsonb(sp)-'id'-'user_id',
        'actions',coalesce((
          select jsonb_agg(to_jsonb(sa)-'admin_note' order by sa.created_at)
          from private.study_actions sa
          where sa.study_participant_id=sp.id
        ),'[]'::jsonb),
        'questionnaires',coalesce((
          select jsonb_agg(to_jsonb(q)-'id'-'study_participant_id' order by q.submitted_at)
          from private.study_questionnaire_responses q
          where q.study_participant_id=sp.id
        ),'[]'::jsonb)
      )
      from private.study_participants sp
      where sp.user_id=v_user_id
    )
  )
  -- Kept as a second object: jsonb_build_object accepts at most 100 arguments.
  || jsonb_build_object(
    'goals',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.user_goals x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'goal_entries',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.recorded_on)
      from public.user_goal_entries x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'custom_tags',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.user_custom_tags x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'feedback_reports',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.feedback_reports x
      where x.user_id=v_user_id
    ),'[]'::jsonb)
  )
  -- Social V2 (0125 à 0128) : tout ce que la personne a écrit ou choisi.
  || jsonb_build_object(
    'social_preferences',(
      select to_jsonb(x) from public.social_preferences x where x.user_id=v_user_id
    ),

    'posts',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.posts x
      where x.author_user_id=v_user_id
    ),'[]'::jsonb),

    'comments',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.comments x
      where x.author_user_id=v_user_id
    ),'[]'::jsonb),

    'outings_organized',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at)
      from public.outings x
      where x.organizer_user_id=v_user_id
    ),'[]'::jsonb),

    'outing_participations',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.joined_at)
      from public.outing_participants x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'challenge_participations',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.invited_at)
      from public.challenge_participants x
      where x.user_id=v_user_id
    ),'[]'::jsonb)
  )
  -- 0137 : ce que l'export oubliait. Les secrets techniques (clés Push, empreintes de
  -- jetons) et l'identifiant des autres personnes n'y figurent jamais.
  || jsonb_build_object(
    'account',(
      select jsonb_build_object('email',u.email,'created_at',u.created_at,
                                'last_sign_in_at',u.last_sign_in_at,
                                'last_active_on',(
                                  select a.last_active_on from private.account_activity a
                                  where a.user_id=u.id
                                ))
      from auth.users u where u.id=v_user_id
    ),

    'body_metrics',jsonb_build_object(
      'consents',coalesce((
        select jsonb_agg(to_jsonb(x)-'id'-'user_id' order by x.granted_at)
        from public.body_metrics_consents x
        where x.user_id=v_user_id
      ),'[]'::jsonb),
      'entries',coalesce((
        select jsonb_agg(to_jsonb(x)-'id'-'user_id' order by x.recorded_on)
        from public.body_metric_entries x
        where x.user_id=v_user_id
      ),'[]'::jsonb)
    ),

    'weekly_contracts',coalesce((
      select jsonb_agg(to_jsonb(x) order by x.week_start)
      from public.weekly_contracts x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'custom_activities',coalesce((
      select jsonb_agg(to_jsonb(x)-'owner_user_id' order by x.label)
      from public.activity_types x
      where x.owner_user_id=v_user_id
    ),'[]'::jsonb),

    'challenges_created',coalesce((
      select jsonb_agg(to_jsonb(x)-'creator_user_id' order by x.created_at)
      from public.challenges x
      where x.creator_user_id=v_user_id
    ),'[]'::jsonb),

    'friend_invites',coalesce((
      select jsonb_agg(jsonb_build_object(
        'created_at',x.created_at,'expires_at',x.expires_at,
        'revoked_at',x.revoked_at,'used_count',x.used_count
      ) order by x.created_at)
      from private.invite_tokens x
      where x.creator_user_id=v_user_id
    ),'[]'::jsonb),

    'push_devices',coalesce((
      select jsonb_agg(jsonb_build_object(
        'device',x.user_agent_summary,'created_at',x.created_at,
        'last_validated_at',x.last_validated_at,'revoked_at',x.revoked_at
      ) order by x.created_at)
      from public.push_subscriptions x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'notifications',coalesce((
      select jsonb_agg(jsonb_build_object(
        'category',x.category,'status',x.status,'due_at',x.due_at,'sent_at',x.sent_at
      ) order by x.due_at)
      from private.notification_jobs x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'technical_events',coalesce((
      select jsonb_agg(jsonb_build_object(
        'source',x.source,'error_code',x.error_code,
        'app_version',x.app_version,'occurred_at',x.occurred_at
      ) order by x.occurred_at)
      from private.technical_events x
      where x.user_id=v_user_id
    ),'[]'::jsonb),

    'study_events',coalesce((
      select jsonb_agg(jsonb_build_object(
        'event_type',x.event_type,'metadata',x.metadata,'occurred_at',x.occurred_at
      ) order by x.occurred_at)
      from private.study_event_log x
      join private.study_participants sp on sp.id=x.study_participant_id
      where sp.user_id=v_user_id
    ),'[]'::jsonb),

    'study_deferrals',coalesce((
      select jsonb_agg(to_jsonb(x)-'study_participant_id' order by x.deferred_until)
      from private.study_questionnaire_deferrals x
      join private.study_participants sp on sp.id=x.study_participant_id
      where sp.user_id=v_user_id
    ),'[]'::jsonb)
  ) into v_payload;

  return v_payload;
end;
$$;

revoke all on function public.export_my_data()
  from public, anon, authenticated;
grant execute on function public.export_my_data()
  to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Planification, avant la purge de la file d'e-mails (3 h 43) qui efface les envois
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
      perform cron.unschedule(jobid) from cron.job
      where jobname in ('myrte-inactive-accounts', 'myrte-purge-expired-study');
      perform cron.schedule('myrte-inactive-accounts', '13 3 * * *',
                            'select private.process_inactive_accounts()');
      perform cron.schedule('myrte-purge-expired-study', '53 3 * * *',
                            'select private.purge_expired_study_data()');
    exception when others then
      raise warning 'pg_cron : planification des suppressions impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_cron indisponible : suppressions automatiques non planifiées en base';
  end if;
end
$$;

commit;
