begin;
select plan(8);

select has_function('public', 'admin_h2_mechanisms', array[]::text[], 'admin_h2_mechanisms exists');

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220108';
  v_a uuid := '11111111-1111-4111-8111-111111110108';
  v_b uuid := '11111111-1111-4111-8111-111111110208';
begin
  insert into auth.users(id, email) values
    (v_res, 'h2_res_0108@example.com'), (v_a, 'h2_a_0108@example.com'), (v_b, 'h2_b_0108@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    (v_res, 'Res 0108', 'res_0108'), (v_a, 'A 0108', 'a_0108'), (v_b, 'B 0108', 'b_0108')
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;

  insert into private.study_participants(id, participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at) values
    ('aaaaaaaa-0000-4000-8000-000000000108', 'T108A', v_a, 't', 't', now() - interval '40 days'),
    ('aaaaaaaa-0000-4000-8000-000000000208', 'T108B', v_b, 't', 't', now() - interval '40 days');

  insert into public.friendships(requester_user_id, addressee_user_id, status, responded_at)
  values (v_a, v_b, 'accepted', now() - interval '20 days');
  insert into public.support_requests(requester_user_id) values (v_a);

  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version) values
    ('aaaaaaaa-0000-4000-8000-000000000108', 'J28', 'final', 28,
     '{"d4a":{"circle":"favorable","support":"neutral","outings":"unused","challenges":"unused","community":"unused"},
       "d4b":{"circle":"favorable","support":"favorable","outings":"unused","challenges":"unused","community":"unused"},
       "d4_pressure":["circle"]}', '{}', 't');
end;
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110108';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111110108","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_h2_mechanisms()$$, '42501', 'admin_forbidden', 'member cannot read H2 mechanisms');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220108';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220108","role":"authenticated","aal":"aal2"}';

select is(jsonb_array_length(public.admin_h2_mechanisms()->'mechanisms'), 5, 'five mechanisms are always listed');
select ok((select (m->>'exposed')::int >= 2 from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m where m->>'key'='circle'),
  'circle exposed counts both friends');
select ok((select (m->>'effective')::int >= 1 from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m where m->>'key'='support'),
  'support effective counts the requester');
select ok((select (m->'motivation'->>'favorable')::int >= 1 from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m where m->>'key'='circle'),
  'declared motivation D4a is counted');
select is((select (m->>'trace_available')::boolean from jsonb_array_elements(public.admin_h2_mechanisms()->'mechanisms') m where m->>'key'='outings'),
  false, 'outings are flagged without traces until the social V2 tables exist');
select ok((public.admin_h2_mechanisms()->'support_24h_link'->>'requests')::int >= 1, 'support requests are linked');

select * from finish();
rollback;
