begin;

-- Durcissement avant l'ouverture (relecture de sécurité du 21/12/2026).
--  1. Export personnel : ajoute les données que l'export oubliait (art. 15 et 20).
--  2. Retrait de l'étude, choix « garder » : les textes libres et les intitulés
--     d'objectifs sont effacés, comme l'écran et l'arbitrage #8 l'annoncent.
--  3. Blocage : coupe aussi les défis, dans les deux sens.
--  4. File d'e-mails : plus aucun contenu conservé après l'envoi, lignes purgées
--     après 30 jours, retours rattachés au compte pour suivre sa suppression.
--  5. Photos : celles d'un compte supprimé sont à effacer sans délai de grâce.
--  6. Colonnes internes (visibilité, modération, organisateur) non lisibles en direct.
--  7. Purges quotidiennes planifiées en base, et RLS sur toutes les tables privées.

-- ---------------------------------------------------------------------------
-- 1. Export personnel (la version reste v5 : clés ajoutées, aucune retirée)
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
                                'last_sign_in_at',u.last_sign_in_at)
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
-- 2. Retrait de l'étude : « garder sous un code, sans vos textes libres »
-- ---------------------------------------------------------------------------
create or replace function private.strip_study_free_text(p_participant_id uuid)
returns void
language sql
security definer
set search_path = private, pg_catalog
as $$
  update private.study_questionnaire_responses r
  set answers=r.answers-array['e1_text','c5','d2_story','d3_detail','d5_keep','d5_improve'],
      targets=case when jsonb_typeof(r.targets->'goals')='array'
        then jsonb_set(r.targets,'{goals}',coalesce((
          select jsonb_agg(g-'title') from jsonb_array_elements(r.targets->'goals') g
        ),'[]'::jsonb))
        else r.targets end
  where r.study_participant_id=p_participant_id;
$$;
revoke all on function private.strip_study_free_text(uuid) from public, anon, authenticated;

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
  else
    perform private.strip_study_free_text(v_p.id);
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

-- Choix déjà enregistrés avant cette migration.
select private.strip_study_free_text(sp.id)
from private.study_participants sp
where sp.withdrawal_data_choice='keep_pseudonymised';

-- ---------------------------------------------------------------------------
-- 3. Blocage et défis
-- ---------------------------------------------------------------------------
create or replace function private.can_view_challenge(p_viewer uuid, p_challenge_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select p_viewer is not null and exists(
    select 1 from public.challenges c
    where c.id = p_challenge_id
      and (c.creator_user_id is null or not private.users_blocked(p_viewer, c.creator_user_id))
      and (
        c.format = 'community'
        or c.creator_user_id = p_viewer
        or exists(select 1 from public.challenge_participants cp
                  where cp.challenge_id = c.id and cp.user_id = p_viewer
                    and cp.status in ('invited', 'accepted'))
      )
  )
$$;
revoke all on function private.can_view_challenge(uuid, uuid) from public, anon, authenticated;

create or replace function public.respond_challenge(
  p_challenge_id uuid, p_accept boolean,
  p_target_value numeric default null, p_goal_label text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  update public.challenge_participants set
    status = case when p_accept then 'accepted' else 'declined' end,
    target_value = case when p_accept then p_target_value else target_value end,
    goal_label = case when p_accept then p_goal_label else goal_label end,
    responded_at = now()
  where challenge_id = p_challenge_id and user_id = v_uid and status = 'invited'
    and exists(select 1 from public.challenges c where c.id = p_challenge_id and c.cancelled_at is null)
    and private.can_view_challenge(v_uid, p_challenge_id);
  if not found then raise exception 'invitation_not_found' using errcode = 'P0002'; end if;
  return true;
end;
$$;
revoke all on function public.respond_challenge(uuid, boolean, numeric, text) from public, anon, authenticated;
grant execute on function public.respond_challenge(uuid, boolean, numeric, text) to authenticated;

create or replace function public.get_challenge(p_challenge_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  c public.challenges;
  v_result jsonb;
  v_total integer;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not private.can_view_challenge(v_uid, p_challenge_id) then
    raise exception 'challenge_not_found' using errcode = 'P0002';
  end if;
  select * into c from public.challenges where id = p_challenge_id;

  if c.format = 'community' then
    select coalesce(sum(private.challenge_actual(cp.user_id, c.starts_on, c.ends_on, 'sessions')), 0)::integer
      into v_total
    from public.challenge_participants cp where cp.challenge_id = c.id and cp.status = 'accepted';
    return jsonb_build_object(
      'id', c.id, 'format', c.format, 'title', c.title, 'starts_on', c.starts_on, 'ends_on', c.ends_on,
      'target_sessions', c.target_sessions,
      'total_sessions', v_total,
      'collective_pct', least(110, round(v_total * 100.0 / c.target_sessions))::integer,
      'participants_count', (select count(*) from public.challenge_participants cp
                             where cp.challenge_id = c.id and cp.status = 'accepted'),
      'joined', exists(select 1 from public.challenge_participants cp
                       where cp.challenge_id = c.id and cp.user_id = v_uid and cp.status = 'accepted'),
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object(
          'user_id', cp.user_id,
          'display', private.display_short(cp.user_id),
          'is_me', cp.user_id = v_uid,
          'sessions', private.challenge_actual(cp.user_id, c.starts_on, c.ends_on, 'sessions')::integer))
        from public.challenge_participants cp
        where cp.challenge_id = c.id and cp.status = 'accepted'
          and (cp.user_id = v_uid or private.are_friends(v_uid, cp.user_id))
      ), '[]'::jsonb)
    );
  end if;

  select jsonb_build_object(
    'id', c.id, 'format', c.format, 'title', c.title, 'starts_on', c.starts_on, 'ends_on', c.ends_on,
    'metric', c.metric, 'mode', c.mode, 'is_creator', c.creator_user_id = v_uid,
    'cancelled', c.cancelled_at is not null,
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', cp.user_id,
        'display', private.display_short(cp.user_id),
        'is_me', cp.user_id = v_uid,
        'status', cp.status,
        'team', cp.team,
        'goal_label', cp.goal_label,
        'pct', private.challenge_score_pct(c.id, cp.user_id)
      ) order by cp.invited_at)
      from public.challenge_participants cp
      where cp.challenge_id = c.id and cp.status in ('invited', 'accepted')
        and not private.users_blocked(v_uid, cp.user_id)
    ), '[]'::jsonb),
    'teams', case when c.format = 'team_vs_team' then coalesce((
      select jsonb_agg(jsonb_build_object('team', t.team, 'mean_pct', t.mean_pct) order by t.team)
      from (
        select cp.team, round(avg(private.challenge_score_pct(c.id, cp.user_id)))::integer as mean_pct
        from public.challenge_participants cp
        where cp.challenge_id = c.id and cp.status = 'accepted' and cp.team is not null
        group by cp.team
      ) t
    ), '[]'::jsonb) end,
    'average_pct', case when c.format = 'week_contract' then (
      select round(avg(private.challenge_score_pct(c.id, cp.user_id)))::integer
      from public.challenge_participants cp where cp.challenge_id = c.id and cp.status = 'accepted'
    ) end
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_challenge(uuid) from public, anon, authenticated;
grant execute on function public.get_challenge(uuid) to authenticated;

create or replace function public.list_my_challenges()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'format', c.format, 'title', c.title,
      'starts_on', c.starts_on, 'ends_on', c.ends_on,
      'my_status', cp.status, 'cancelled', c.cancelled_at is not null,
      'my_pct', private.challenge_score_pct(c.id, v_uid)
    ) order by c.ends_on desc)
    from public.challenge_participants cp
    join public.challenges c on c.id = cp.challenge_id
    where cp.user_id = v_uid and cp.status in ('invited', 'accepted')
      and private.can_view_challenge(v_uid, c.id)
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.list_my_challenges() from public, anon, authenticated;
grant execute on function public.list_my_challenges() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. File d'e-mails
-- ---------------------------------------------------------------------------
create or replace function private.enqueue_feedback_admin_email()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  insert into private.email_outbox(kind,user_id,payload,idempotency_key)
  values (
    'feedback_admin',new.user_id,
    jsonb_build_object(
      'kind',new.kind,'severity',new.severity,'route_path',new.route_path,
      'category',new.category,'summary',left(new.summary,300)
    ),
    'feedback:'||new.id::text
  )
  on conflict (idempotency_key) do nothing;
  return new;
end;
$$;
revoke all on function private.enqueue_feedback_admin_email() from public, anon, authenticated;

create or replace function public.complete_email_outbox(
  p_email_id uuid,
  p_claim_token uuid,
  p_success boolean,
  p_error_code text default null,
  p_retryable boolean default false
)
returns text
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_row private.email_outbox;
  v_status text;
begin
  select * into v_row from private.email_outbox o
  where o.id=p_email_id and o.claim_token=p_claim_token and o.status='sending'
  for update;
  if not found then
    return 'stale';
  end if;

  if p_success then
    v_status:='sent';
  elsif p_retryable and v_row.attempts+1<5 then
    v_status:='pending';
  else
    v_status:='failed';
  end if;

  update private.email_outbox
  set status=v_status,
      attempts=attempts+1,
      claim_token=null,
      last_error=left(p_error_code,60),
      not_before=case when v_status='pending'
        then now()+make_interval(mins=>5*(attempts+1)) else not_before end,
      sent_at=case when v_status='sent' then now() else null end,
      -- Plus aucune adresse, aucun jeton ni aucun texte conservé une fois l'e-mail traité.
      to_email=case when v_status='pending' then to_email else null end,
      payload=case when v_status='pending' then payload else '{}'::jsonb end
  where id=v_row.id;
  return v_status;
end;
$$;
revoke all on function public.complete_email_outbox(uuid, uuid, boolean, text, boolean) from public, anon, authenticated;
grant execute on function public.complete_email_outbox(uuid, uuid, boolean, text, boolean) to service_role;

update private.email_outbox
set payload='{}'::jsonb,to_email=null
where status in ('sent','failed','cancelled');

-- 30 jours : au-delà de toute fenêtre de jalon (5 jours) et de la durée de vie d'une
-- invitation (7 jours), la clé d'idempotence ne sert plus.
create or replace function private.purge_email_outbox()
returns integer
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  v_deleted integer;
begin
  delete from private.email_outbox
  where status in ('sent','failed','cancelled')
    and created_at<now()-interval '30 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
revoke all on function private.purge_email_outbox() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Photos d'un compte supprimé
-- ---------------------------------------------------------------------------
create or replace function public.list_orphan_post_photos(p_older_than interval default interval '24 hours')
returns table(name text)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute
    'select o.name from storage.objects o
     where o.bucket_id = $1
       and (o.created_at < now() - $2
            or not exists (select 1 from auth.users u
                           where u.id::text = split_part(o.name, ''/'', 1)))
       and not exists (select 1 from public.posts p where p.photo_path = o.name)
     order by o.created_at
     limit 500'
    using 'post-photos', p_older_than;
end;
$$;
revoke all on function public.list_orphan_post_photos(interval) from public, anon, authenticated;
grant execute on function public.list_orphan_post_photos(interval) to service_role;

-- ---------------------------------------------------------------------------
-- 6. Lecture directe limitée aux colonnes affichées. La visibilité d'un post, son
--    masquage et l'organisateur d'une sortie publique ne sortent que par les RPC,
--    qui savent à qui les montrer.
-- ---------------------------------------------------------------------------
revoke select on table public.posts, public.outings, public.challenges from authenticated;
grant select (id, author_user_id, body, photo_path, created_at, edited_at)
  on table public.posts to authenticated;
grant select (id, title, commune_id, weekday, start_time, activity_type_id, duration_minutes,
              distance_km, is_public, cancelled_at, created_at)
  on table public.outings to authenticated;
grant select (id, format, title, starts_on, ends_on, metric, mode, target_sessions,
              cancelled_at, created_at)
  on table public.challenges to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Purges planifiées et RLS des tables privées
-- ---------------------------------------------------------------------------
alter table private.invite_tokens enable row level security;
alter table private.study_participants enable row level security;
alter table private.notification_jobs enable row level security;
alter table private.study_event_log enable row level security;
alter table private.admin_roles enable row level security;
alter table private.admin_audit_log enable row level security;
alter table private.technical_events enable row level security;
alter table private.study_actions enable row level security;

-- Même principe que 0124 : ni HTTP ni secret, et la migration n'échoue jamais si
-- pg_cron est absent. La purge des retraits reste aussi appelée par le worker.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
      perform cron.unschedule(jobid) from cron.job
      where jobname in ('myrte-purge-study-withdrawals', 'myrte-purge-email-outbox');
      perform cron.schedule('myrte-purge-study-withdrawals', '33 3 * * *',
                            'select public.purge_unanswered_study_withdrawals()');
      perform cron.schedule('myrte-purge-email-outbox', '43 3 * * *',
                            'select private.purge_email_outbox()');
    exception when others then
      raise warning 'pg_cron : planification des purges impossible (%)', sqlerrm;
    end;
  else
    raise warning 'pg_cron indisponible : purges des retraits et des e-mails non planifiées en base';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 8. Minimisation : la fiche participant de l'admin ne renvoie plus la date de
--    dernière activité, que le registre (TR-05) ne prévoit pas. Le corps est
--    celui de 0051, sans cette colonne.
-- ---------------------------------------------------------------------------
drop function if exists public.admin_participant_summary(text);

create function public.admin_participant_summary(p_participant_code text)
returns table(
  participant_code text,
  study_version text,
  enrolled_at timestamptz,
  consent_verified_at timestamptz,
  withdrawn_at timestamptz,
  study_completed_at timestamptz,
  onboarding_completed_at timestamptz,
  weeks_since_enrollment integer,
  current_week_review_completed boolean,
  app_version_at_entry text,
  behavioral_data_visible boolean
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_participant private.study_participants;
  v_behavior_visible boolean;
  v_timezone text;
  v_local_today date;
  v_current_week_start date;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode='42501';
  end if;

  select *
  into v_participant
  from private.study_participants sp
  where sp.participant_code=p_participant_code;

  if not found then
    return;
  end if;

  select coalesce(p.timezone,'Europe/Paris')
  into v_timezone
  from public.profiles p
  where p.user_id=v_participant.user_id;

  v_timezone:=coalesce(v_timezone,'Europe/Paris');
  v_local_today:=(now() at time zone v_timezone)::date;
  v_current_week_start:=
    v_local_today-(extract(isodow from v_local_today)::int-1);

  v_behavior_visible:=
    v_participant.research_data_allowed
    and v_participant.withdrawn_at is null;

  insert into private.admin_audit_log(
    admin_user_id,action_type,target_type,target_id,metadata
  ) values (
    auth.uid(),
    'research_participant_summary_viewed',
    'study_participant',
    p_participant_code,
    jsonb_build_object(
      'behavioral_data_visible',v_behavior_visible
    )
  );

  return query
  select
    v_participant.participant_code,
    v_participant.study_version,
    v_participant.enrolled_at,
    v_participant.consent_verified_at,
    v_participant.withdrawn_at,
    v_participant.study_completed_at,
    case
      when v_behavior_visible then p.onboarding_completed_at
      else null
    end,
    greatest(
      0,
      floor(
        extract(epoch from (now()-v_participant.enrolled_at))/604800
      )::int
    ),
    case
      when v_behavior_visible then exists(
        select 1
        from public.weekly_reviews wr
        where wr.user_id=v_participant.user_id
          and wr.week_start=v_current_week_start
      )
      else null
    end,
    v_participant.app_version_at_entry,
    v_behavior_visible
  from (select 1) base
  left join public.profiles p
    on p.user_id=v_participant.user_id;
end;
$$;

revoke all on function public.admin_participant_summary(text)
  from public, anon, authenticated;
grant execute on function public.admin_participant_summary(text)
  to authenticated;

commit;
