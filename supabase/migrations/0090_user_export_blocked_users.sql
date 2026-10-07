begin;

-- Personal export v4 adds only blocks created by the caller.
-- It must never reveal users who blocked the caller.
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
    'export_version','myrte-user-export-v4',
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
        ),'[]'::jsonb)
      )
      from private.study_participants sp
      where sp.user_id=v_user_id
    )
  ) into v_payload;

  return v_payload;
end;
$$;

revoke all on function public.export_my_data()
  from public, anon, authenticated;
grant execute on function public.export_my_data()
  to authenticated;

commit;
