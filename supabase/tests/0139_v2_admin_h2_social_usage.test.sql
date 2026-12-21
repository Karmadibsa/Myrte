begin;
select plan(11);

-- Trois personnes : A et B amies, C sans ami. D est retirée de l'étude.
create temp table base as select null::jsonb as r;
grant all on base to authenticated;

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220139';
  u uuid[] := array['11111111-1111-4111-8111-111111110139', '11111111-1111-4111-8111-111111110239',
                    '11111111-1111-4111-8111-111111110339', '11111111-1111-4111-8111-111111110439']::uuid[];
begin
  insert into auth.users(id, email)
  select x, 'h2_0139_' || n || '@example.com' from unnest(u || v_res) with ordinality t(x, n);
  insert into public.profiles(user_id, display_name, social_handle)
  select x, 'H2 0139', 'h2_0139_' || n from unnest(u || v_res) with ordinality t(x, n)
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;
  insert into private.study_participants(participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, withdrawn_at)
  select 'T139' || n, x, 't', 't', now() - interval '40 days', case when n = 4 then now() end
  from unnest(u) with ordinality t(x, n);
  insert into public.friendships(requester_user_id, addressee_user_id, status, responded_at)
  values (u[1], u[2], 'accepted', now());
end;
$$;

-- Ancien état mesuré d'abord : les attentes portent sur les écarts, pas sur la base entière.
create function pg_temp.mech(p_key text, p_field text) returns text language sql as $$
  select m->>p_field from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m
  where m->>'key' = p_key
$$;
create function pg_temp.base(p_key text, p_field text) returns integer language sql as $$
  select (m->>p_field)::integer from base, jsonb_array_elements(r->'mechanisms') m
  where m->>'key' = p_key
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110139';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110139","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_h2_mechanisms()$$, '42501', 'admin_forbidden', 'a member cannot read H2 mechanisms');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220139';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220139","role":"authenticated","aal":"aal2"}';
update base set r = public.admin_h2_mechanisms();

reset role;
do $$
declare
  a uuid := '11111111-1111-4111-8111-111111110139';
  b uuid := '11111111-1111-4111-8111-111111110239';
  c uuid := '11111111-1111-4111-8111-111111110339';
  d uuid := '11111111-1111-4111-8111-111111110439';
  o1 uuid := 'aaaaaaaa-0000-4000-8000-000000000139';
  o2 uuid := 'aaaaaaaa-0000-4000-8000-000000000239';
  duel uuid := 'bbbbbbbb-0000-4000-8000-000000000139';
  coop uuid := 'bbbbbbbb-0000-4000-8000-000000000239';
begin
  insert into public.outings(id, organizer_user_id, title, commune_id, weekday, start_time,
    activity_type_id, duration_minutes)
  select x, a, 'Sortie 0139', (select id from public.communes order by id limit 1), 3, '18:30',
    (select id from public.activity_types where canonical_key = 'running'), 45
  from unnest(array[o1, o2]) x;
  -- A participe à deux sorties : une seule personne comptée. D est retirée : pas comptée.
  insert into public.outing_participants(outing_id, user_id) values (o1, a), (o2, a), (o1, c), (o1, d);
  insert into public.challenges(id, creator_user_id, format, title, starts_on, ends_on, target_sessions)
  values (duel, a, 'week_contract', 'Défi 0139', current_date, current_date + 7, null),
         (coop, null, 'community', 'Coopératif 0139', current_date, current_date + 7, 10);
  -- A a accepté, B n'a pas répondu. C a rejoint le défi coopératif, B l'a quitté.
  insert into public.challenge_participants(challenge_id, user_id, status) values
    (duel, a, 'accepted'), (duel, b, 'invited'), (coop, c, 'accepted'), (coop, b, 'left');
end;
$$;

set local role authenticated;
select is(jsonb_array_length(public.admin_h2_mechanisms()->'mechanisms'), 5, 'five mechanisms are always listed');
select ok((select bool_and((m->>'trace_available')::boolean)
           from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m), 'every mechanism is counted');
select is(pg_temp.mech('outings', 'effective')::int - pg_temp.base('outings', 'effective'), 2,
  'outings count each person once and leave out withdrawn people');
select is(pg_temp.mech('challenges', 'effective')::int - pg_temp.base('challenges', 'effective'), 1,
  'an unanswered invitation is not a use');
select is(pg_temp.mech('community', 'effective')::int - pg_temp.base('community', 'effective'), 1,
  'the community challenge counts who joined and stayed');
select is(pg_temp.mech('outings', 'exposed'), null, 'outings exposure is not measured');
select is(pg_temp.mech('community', 'exposed'), null, 'community exposure is not measured');
select is(pg_temp.mech('challenges', 'exposed'), pg_temp.mech('circle', 'exposed'),
  'friend challenges are exposed to people with a friend');
select is(pg_temp.mech('circle', 'effective')::int, pg_temp.base('circle', 'effective'), 'circle is unchanged');
select is(pg_temp.mech('support', 'effective')::int, pg_temp.base('support', 'effective'), 'support is unchanged');

select * from finish();
rollback;
