begin;
select plan(5);

insert into auth.users(id,email)
values ('dddddddd-8888-4888-8888-888888888888','profile-history@myrte.test');

insert into public.profiles(
  user_id,display_name,social_handle,timezone,onboarding_completed_at
) values (
  'dddddddd-8888-4888-8888-888888888888',
  'History User',
  'history_user',
  'Europe/Paris',
  now()
);

insert into public.practice_profiles(
  user_id,current_situation,why_text,goal_text,
  realistic_min_sessions_per_week,normal_sessions_per_week
) values (
  'dddddddd-8888-4888-8888-888888888888',
  'starting',
  'Pourquoi privé initial',
  'Objectif initial',
  1,
  2
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='dddddddd-8888-4888-8888-888888888888';

select lives_ok(
  $$select public.update_profile_settings(
    'History User',
    'history_user',
    'restarting'::public.current_situation,
    'Pourquoi privé modifié',
    'Objectif initial',
    1::smallint,
    2::smallint,
    null::smallint,
    null::time,
    'Europe/Paris'
  )$$,
  'profile settings can change current situation'
);

select is(
  (select count(*)::int
   from public.practice_profile_changes
   where user_id=auth.uid()
     and field_name='current_situation'),
  1,
  'current situation change is recorded once'
);

select is(
  (select new_value #>> '{}'
   from public.practice_profile_changes
   where user_id=auth.uid()
     and field_name='current_situation'
   order by changed_at desc
   limit 1),
  'restarting',
  'current situation history stores structured new value'
);

select is(
  (select count(*)::int
   from public.practice_profile_changes
   where user_id=auth.uid()
     and field_name='why_text'),
  0,
  'private why text is deliberately not duplicated in change history'
);

reset role;

select throws_ok(
  $$insert into public.practice_profile_changes(
    user_id,field_name,old_value,new_value,source
  ) values (
    'dddddddd-8888-4888-8888-888888888888',
    'typo_field',
    'null'::jsonb,
    'null'::jsonb,
    'settings'
  )$$,
  '23514',
  null,
  'change history rejects unknown field names'
);

select * from finish();
rollback;
