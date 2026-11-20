begin;
select plan(5);

select has_function(
  'private','minimize_practice_profile_change',
  array[]::text[],
  'profile change minimization trigger function exists'
);

insert into auth.users(id,email)
values ('cccccccc-7777-4777-8777-777777777771','profile-min@myrte.test');

insert into public.practice_profile_changes(
  user_id,field_name,old_value,new_value,source
) values (
  'cccccccc-7777-4777-8777-777777777771',
  'goal_text',
  '"ancien objectif"'::jsonb,
  '"nouvel objectif"'::jsonb,
  'settings'
);

select is(
  (
    select old_value
    from public.practice_profile_changes
    where user_id='cccccccc-7777-4777-8777-777777777771'
      and field_name='goal_text'
    order by changed_at desc
    limit 1
  ),
  null::jsonb,
  'historical goal text old value is minimized'
);

select is(
  (
    select new_value
    from public.practice_profile_changes
    where user_id='cccccccc-7777-4777-8777-777777777771'
      and field_name='goal_text'
    order by changed_at desc
    limit 1
  ),
  null::jsonb,
  'historical goal text new value is minimized'
);

insert into public.practice_profile_changes(
  user_id,field_name,old_value,new_value,source
) values (
  'cccccccc-7777-4777-8777-777777777771',
  'normal_sessions_per_week',
  '2'::jsonb,
  '3'::jsonb,
  'settings'
);

select is(
  (
    select old_value
    from public.practice_profile_changes
    where user_id='cccccccc-7777-4777-8777-777777777771'
      and field_name='normal_sessions_per_week'
    order by changed_at desc
    limit 1
  ),
  '2'::jsonb,
  'non-sensitive structured history remains available'
);

select is(
  (
    select new_value
    from public.practice_profile_changes
    where user_id='cccccccc-7777-4777-8777-777777777771'
      and field_name='normal_sessions_per_week'
    order by changed_at desc
    limit 1
  ),
  '3'::jsonb,
  'structured history keeps useful new value'
);

select * from finish();
rollback;
