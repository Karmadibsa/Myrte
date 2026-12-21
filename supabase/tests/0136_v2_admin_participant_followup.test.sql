begin;
select plan(12);

select has_function('public', 'admin_participant_followup', array[]::text[], 'admin_participant_followup exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220136';
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_monday date := v_today - (extract(isodow from v_today)::int - 1);
  v_i int;
  v_u uuid;
begin
  -- La fin de collecte est fixe en base : la repousser garde le test valable à toute date.
  update private.study_settings set collection_ends_on = greatest(collection_ends_on, v_today + 200);
  insert into auth.users(id, email) values (v_res, 'fu_res_0136@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_res, 'Res 0136', 'res_0136') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;

  for v_i in 1..5 loop
    v_u := ('11111111-1111-4111-8111-11111111' || v_i || '136')::uuid;
    insert into auth.users(id, email) values (v_u, 'fu_' || v_i || '_0136@example.com');
    insert into public.profiles(user_id, display_name, social_handle)
    values (v_u, 'Fu ' || v_i, 'fu_' || v_i || '_0136') on conflict (user_id) do nothing;
  end loop;

  -- A et B : J1 il y a 5 semaines (jour 36 à 42). C : J1 lundi de cette semaine.
  -- D : retirée. E : consentement non vérifié.
  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, consent_verified_at, withdrawn_at) values
    ('aaaaaaaa-0000-4000-8000-000000001136', 'T136A', '11111111-1111-4111-8111-111111111136', 't', 't',
      (v_monday - 35) + time '12:00', (v_monday - 35) + time '12:00', null),
    ('aaaaaaaa-0000-4000-8000-000000002136', 'T136B', '11111111-1111-4111-8111-111111112136', 't', 't',
      (v_monday - 35) + time '12:00', (v_monday - 35) + time '12:00', null),
    ('aaaaaaaa-0000-4000-8000-000000003136', 'T136C', '11111111-1111-4111-8111-111111113136', 't', 't',
      v_monday + time '00:30', v_monday + time '00:30', null),
    ('aaaaaaaa-0000-4000-8000-000000004136', 'T136D', '11111111-1111-4111-8111-111111114136', 't', 't',
      (v_monday - 35) + time '12:00', (v_monday - 35) + time '12:00', now()),
    ('aaaaaaaa-0000-4000-8000-000000005136', 'T136E', '11111111-1111-4111-8111-111111115136', 't', 't',
      (v_monday - 35) + time '12:00', null, null);

  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version) values
    ('aaaaaaaa-0000-4000-8000-000000001136', 'J0', 'initial', 0, '{}', '{}', 't'),
    ('aaaaaaaa-0000-4000-8000-000000001136', 'J14', 'mid', 14, '{}', '{}', 't'),
    ('aaaaaaaa-0000-4000-8000-000000001136', 'J28', 'final', 28, '{}', '{}', 't'),
    ('aaaaaaaa-0000-4000-8000-000000002136', 'J0', 'initial', 0, '{}', '{}', 't');
end;
$$;

create function pg_temp.fu(p_code text) returns jsonb language sql as $$
  select p from jsonb_array_elements(public.admin_participant_followup()->'participants') p
  where p->>'participant_code' = p_code
$$;
create function pg_temp.states(p_code text) returns text language sql as $$
  select string_agg((m->>'key') || ':' || (m->>'state'), ' ' order by o)
  from jsonb_array_elements(pg_temp.fu(p_code)->'milestones') with ordinality x(m, o)
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111136';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111136","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_participant_followup()$$, '42501', 'admin_forbidden', 'a member cannot read the follow-up');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220136';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220136","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.admin_participant_followup()$$, '42501', 'admin_forbidden', 'AAL1 is not enough');

set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220136","role":"authenticated","aal":"aal2"}';

-- J42 ouvre au jour 42, un dimanche : à venir du lundi au samedi, ouvert le dimanche.
select ok(pg_temp.states('T136A') in (
  'J0:received J14:received J28:received J42:upcoming',
  'J0:received J14:received J28:received J42:open'), 'answered milestones are received');
select ok(pg_temp.states('T136B') like 'J0:received J14:missed J28:missed J42:%', 'closed windows without answer are missed');
select is(pg_temp.states('T136C'), 'J0:open J14:upcoming J28:upcoming J42:upcoming', 'a new participant has J0 open');
select ok((pg_temp.fu('T136C')->>'study_day')::int between 1 and 7, 'study day starts at 1 on J1');
select is(
  (pg_temp.fu('T136B')->'milestones'->2->>'closes_on')::date - (pg_temp.fu('T136B')->>'j1')::date,
  31, 'J28 stays open until J32');
select ok(pg_temp.fu('T136D') is null, 'a withdrawn person is absent');
select ok(pg_temp.fu('T136E') is null, 'a person without verified consent is absent');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(pg_temp.fu('T136A')) k),
  array['j1', 'milestones', 'participant_code', 'study_day'],
  'no answer, activity or presence date is exposed');

reset role;
select ok((select count(*) > 0 from private.admin_audit_log
  where action_type = 'research_participant_followup_viewed'
    and admin_user_id = '22222222-2222-4222-8222-222222220136'), 'each read is audited');

select * from finish();
rollback;
