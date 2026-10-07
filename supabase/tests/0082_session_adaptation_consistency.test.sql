begin;
select plan(6);

insert into auth.users(id,email)
values ('11111111-9999-4999-8999-111111111111','adaptation-guard@myrte.test');

insert into public.profiles(user_id,display_name)
values ('11111111-9999-4999-8999-111111111111','Adaptation Guard');

insert into public.sessions(
  id,user_id,activity_type_id,origin,planning_precision,planned_date,
  current_planning_state,result_status,actual_activity_type_id,result_recorded_at
)
select
  'aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa',
  '11111111-9999-4999-8999-111111111111',
  id,
  'planned','date',current_date,'scheduled','completed_adapted',id,now()
from public.activity_types
where canonical_key='running';

select throws_ok(
  $$insert into public.session_adaptations(
    session_id,changed_activity
  ) values (
    'aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa',true
  )$$,
  '23514',
  'changed_activity_requires_different_actual_activity',
  'changed_activity cannot be true when actual activity equals planned activity'
);

select lives_ok(
  $$insert into public.session_adaptations(
    session_id,changed_duration
  ) values (
    'aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa',true
  )$$,
  'non-activity adaptation remains valid when activity did not change'
);

update public.sessions
set actual_activity_type_id=(
  select id from public.activity_types where canonical_key='cycling'
)
where id='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa';

select throws_ok(
  $$update public.session_adaptations
    set changed_activity=false,
        changed_duration=true
    where session_id='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa'$$,
  '23514',
  'different_actual_activity_requires_changed_activity',
  'different actual activity requires changed_activity'
);

select lives_ok(
  $$update public.session_adaptations
    set changed_activity=true
    where session_id='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa'$$,
  'changed_activity is valid when actual activity differs'
);

update public.sessions
set result_status='completed_as_planned'
where id='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa';

select throws_ok(
  $$update public.session_adaptations
    set changed_duration=false,
        changed_activity=true
    where session_id='aaaaaaaa-9999-4999-8999-aaaaaaaaaaaa'$$,
  '23514',
  'adaptation_requires_completed_adapted',
  'adaptation rows cannot be mutated for a non-adapted result'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'private.enforce_session_adaptation_consistency()',
    'EXECUTE'
  ),
  'browser role cannot execute the invariant trigger function directly'
);

select * from finish();
rollback;
