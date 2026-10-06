begin;
select plan(6);

-- PTEST05 views PTEST04. PTEST04 shares completed activity to friends and goal only to close friends.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
select ok(public.resolve_social_permission(
  '00000000-0000-4000-8000-000000000004',auth.uid(),null,'completed_activity'
),'friend preset grants completed activity');
select ok(public.resolve_social_permission(
  '00000000-0000-4000-8000-000000000004',auth.uid(),null,'goal_text'
),'owner close-friend classification grants close preset');
select is((select count(*)::int from public.get_social_recent_activity(20) where owner_user_id='00000000-0000-4000-8000-000000000004'),1,'social activity function returns allowed owner activity');
select is((select goal_text from public.get_social_profile_summary('00000000-0000-4000-8000-000000000004')),'Continuer sans pression.','social profile returns allowed goal');

-- PTEST07 must not see PTEST06 because PTEST06 blocked PTEST07.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000007';
select ok(not public.resolve_social_permission(
  '00000000-0000-4000-8000-000000000006',auth.uid(),null,'completed_activity'
),'block denies social permission');
select is((select count(*)::int from public.get_social_profile_summary('00000000-0000-4000-8000-000000000006')),0,'blocked social profile returns no row');

select * from finish();
rollback;
