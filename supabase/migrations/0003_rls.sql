begin;

-- Enable RLS on every public user-data table.
alter table public.practice_profiles enable row level security;
alter table public.practice_profile_changes enable row level security;
alter table public.activity_types enable row level security;
alter table public.user_activity_preferences enable row level security;
alter table public.sessions enable row level security;
alter table public.session_planning_events enable row level security;
alter table public.reason_catalog enable row level security;
alter table public.session_result_reasons enable row level security;
alter table public.planning_event_reasons enable row level security;
alter table public.session_adaptations enable row level security;
alter table public.session_feelings enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.weekly_adjustments enable row level security;
alter table public.trends enable row level security;
alter table public.trend_evidence enable row level security;
alter table public.friendships enable row level security;
alter table public.close_friend_flags enable row level security;
alter table public.user_blocks enable row level security;
alter table public.sharing_presets enable row level security;
alter table public.sharing_person_overrides enable row level security;
alter table public.session_sharing_overrides enable row level security;
alter table public.encouragements enable row level security;
alter table public.support_requests enable row level security;
alter table public.support_request_recipients enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_person_preferences enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.app_releases enable row level security;

revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

-- Owner-only direct tables.
grant select, insert, update, delete on public.practice_profiles to authenticated;
create policy practice_profiles_owner_all on public.practice_profiles for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select on public.practice_profile_changes to authenticated;
create policy practice_profile_changes_owner_select on public.practice_profile_changes for select to authenticated
using ((select auth.uid()) = user_id);

grant select, insert, update on public.activity_types to authenticated;
create policy activity_types_select on public.activity_types for select to authenticated
using (is_system or owner_user_id = (select auth.uid()));
create policy activity_types_owner_insert on public.activity_types for insert to authenticated
with check (not is_system and owner_user_id = (select auth.uid()));
create policy activity_types_owner_update on public.activity_types for update to authenticated
using (not is_system and owner_user_id = (select auth.uid()))
with check (not is_system and owner_user_id = (select auth.uid()));

grant select, insert, update, delete on public.user_activity_preferences to authenticated;
create policy user_activity_preferences_owner_all on public.user_activity_preferences for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.sessions to authenticated;
create policy sessions_owner_all on public.sessions for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select on public.session_planning_events to authenticated;
create policy session_planning_events_owner_select on public.session_planning_events for select to authenticated
using ((select auth.uid()) = user_id);

grant select on public.reason_catalog to authenticated;
create policy reason_catalog_authenticated_select on public.reason_catalog for select to authenticated using (true);

grant select on public.session_result_reasons to authenticated;
create policy session_result_reasons_owner_select on public.session_result_reasons for select to authenticated
using (exists(select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid())));

grant select on public.planning_event_reasons to authenticated;
create policy planning_event_reasons_owner_select on public.planning_event_reasons for select to authenticated
using (exists(select 1 from public.session_planning_events e where e.id = planning_event_id and e.user_id = (select auth.uid())));

grant select on public.session_adaptations to authenticated;
create policy session_adaptations_owner_select on public.session_adaptations for select to authenticated
using (exists(select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid())));

grant select on public.session_feelings to authenticated;
create policy session_feelings_owner_select on public.session_feelings for select to authenticated
using (exists(select 1 from public.sessions s where s.id = session_id and s.user_id = (select auth.uid())));

grant select, insert, update, delete on public.weekly_reviews to authenticated;
create policy weekly_reviews_owner_all on public.weekly_reviews for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select on public.weekly_adjustments to authenticated;
create policy weekly_adjustments_owner_select on public.weekly_adjustments for select to authenticated
using ((select auth.uid()) = user_id);

grant select on public.trends to authenticated;
create policy trends_owner_select on public.trends for select to authenticated
using ((select auth.uid()) = user_id);

grant select on public.trend_evidence to authenticated;
create policy trend_evidence_owner_select on public.trend_evidence for select to authenticated
using (exists(select 1 from public.trends t where t.id = trend_id and t.user_id = (select auth.uid())));

-- Relationship tables: read visibility only for explicitly involved parties. Transitions are RPC-owned later.
grant select on public.friendships to authenticated;
create policy friendships_party_select on public.friendships for select to authenticated
using ((select auth.uid()) in (requester_user_id, addressee_user_id));

grant select, insert, update, delete on public.close_friend_flags to authenticated;
create policy close_friend_flags_owner_all on public.close_friend_flags for all to authenticated
using ((select auth.uid()) = owner_user_id) with check ((select auth.uid()) = owner_user_id);

grant select, insert, delete on public.user_blocks to authenticated;
create policy user_blocks_owner_all on public.user_blocks for all to authenticated
using ((select auth.uid()) = blocker_user_id) with check ((select auth.uid()) = blocker_user_id);

grant select, insert, update, delete on public.sharing_presets to authenticated;
create policy sharing_presets_owner_all on public.sharing_presets for all to authenticated
using ((select auth.uid()) = owner_user_id) with check ((select auth.uid()) = owner_user_id);

grant select, insert, update, delete on public.sharing_person_overrides to authenticated;
create policy sharing_person_overrides_owner_all on public.sharing_person_overrides for all to authenticated
using ((select auth.uid()) = owner_user_id) with check ((select auth.uid()) = owner_user_id);

grant select, insert, update, delete on public.session_sharing_overrides to authenticated;
create policy session_sharing_overrides_owner_all on public.session_sharing_overrides for all to authenticated
using ((select auth.uid()) = owner_user_id and exists(select 1 from public.sessions s where s.id=session_id and s.user_id=(select auth.uid())))
with check ((select auth.uid()) = owner_user_id and exists(select 1 from public.sessions s where s.id=session_id and s.user_id=(select auth.uid())));

grant select on public.encouragements to authenticated;
create policy encouragements_party_select on public.encouragements for select to authenticated
using ((select auth.uid()) in (sender_user_id, recipient_user_id));

grant select on public.support_requests to authenticated;
create policy support_requests_requester_select on public.support_requests for select to authenticated
using ((select auth.uid()) = requester_user_id);

grant select on public.support_request_recipients to authenticated;
create policy support_request_recipients_party_select on public.support_request_recipients for select to authenticated
using (
  (select auth.uid()) = recipient_user_id
  or exists (
    select 1 from public.support_requests sr
    where sr.id = support_request_id and sr.requester_user_id = (select auth.uid())
  )
);

grant select, insert, update, delete on public.notification_preferences to authenticated;
create policy notification_preferences_owner_all on public.notification_preferences for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.notification_person_preferences to authenticated;
create policy notification_person_preferences_owner_all on public.notification_person_preferences for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, delete on public.push_subscriptions to authenticated;
create policy push_subscriptions_owner_all on public.push_subscriptions for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- App releases are readable to authenticated users, written server-side only.
grant select on public.app_releases to authenticated;
create policy app_releases_authenticated_select on public.app_releases for select to authenticated using (true);

commit;
