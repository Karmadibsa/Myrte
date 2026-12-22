begin;
select plan(9);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000004';

select ok(
  exists(select 1 from public.get_circle_relationships() where other_user_id='00000000-0000-4000-8000-000000000005' and relationship_status='accepted'),
  'circle projection exposes accepted relation'
);
select ok(
  exists(select 1 from public.get_circle_relationships() where other_user_id='00000000-0000-4000-8000-000000000005' and is_close_friend and can_request_support),
  'PTEST04 may request support from close friend PTEST05 who opted in'
);
select lives_ok(
  $$select public.set_sharing_preset('friend','goal_text',true)$$,
  'friend sharing preset can be enabled through guarded RPC'
);
select ok(
  exists(select 1 from public.get_my_sharing_presets() where audience='close_friend' and permission_key='goal_text' and allowed),
  'enabling a friend preset also keeps close-friend preset enabled'
);
select throws_ok(
  $$select public.set_sharing_preset('close_friend','goal_text',false)$$,
  '23514','close_friend_preset_cannot_be_less_than_friend',
  'close-friend group default cannot be less permissive than friend default'
);
select is((select count(*)::int from public.get_my_study_context()),1,'participant sees exactly their own study context');
select is((select participant_code from public.get_my_study_context()),'PTEST04','study projection exposes own pseudonymous participant code');
select ok(public.get_home_summary() ? 'study_actions','home summary exposes participant study actions as a separate task list');

set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
-- Une seule personne suffit à mettre fin à l'accord d'amis proches, pour les deux (0149).
do $$ begin
  perform public.set_close_friend('00000000-0000-4000-8000-000000000004'::uuid,false);
end $$;
select throws_ok(
  $$select public.create_support_request_idempotent(array['00000000-0000-4000-8000-000000000004'::uuid], '11111111-0000-4000-8000-000000000011'::uuid)$$,
  '23514','close_friend_required',
  'accepted friendship alone is insufficient for support request'
);

select * from finish();
rollback;
