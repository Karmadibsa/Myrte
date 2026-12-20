begin;
select plan(11);

select has_table('private', 'install_event_counts', 'install_event_counts exists');
select has_function('public', 'record_install_event', array['text'], 'record_install_event exists');

do $$
begin
  insert into auth.users(id, email) values
    ('11111111-1111-4111-8111-111111110135', 'inst_a_0135@example.com'),
    ('22222222-2222-4222-8222-222222220135', 'inst_r_0135@example.com') on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    ('11111111-1111-4111-8111-111111110135', 'A 0135', 'a_0135'),
    ('22222222-2222-4222-8222-222222220135', 'R 0135', 'r_0135') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values ('22222222-2222-4222-8222-222222220135', 'researcher_admin', true, null) on conflict do nothing;
end;
$$;

set local role anon;
select throws_ok($$select public.record_install_event('gate_shown')$$, '42501', null, 'anon has no direct EXECUTE');
reset role;
set local role service_role;
select lives_ok($$select public.record_install_event('gate_shown')$$, 'the server function can count the install screen');
select lives_ok($$select public.record_install_event('installed')$$, 'the server function can count a first installed opening');
select throws_ok($$select public.record_install_event('autre')$$, '22023', 'invalid_event', 'unknown events are refused');
reset role;
set local role anon;
select throws_ok($$select * from private.install_event_counts$$, '42501', null, 'anon cannot read the counters');
select throws_ok($$select public.admin_install_funnel()$$, '42501', null, 'anon cannot read the funnel');

reset role;
-- Plafond quotidien : 2000, puis les appels sont ignorés sans erreur.
update private.install_event_counts set total = 2000 where event = 'gate_shown';
set local role service_role;
select lives_ok($$select public.record_install_event('gate_shown')$$, 'a call over the cap is ignored without error');
reset role;
select is((select total from private.install_event_counts where event = 'gate_shown'), 2000, 'daily cap stops the counter');

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220135';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220135","role":"authenticated","aal":"aal2"}';
select ok((public.admin_install_funnel()->>'installed')::int >= 1, 'researcher admin reads the totals');

select * from finish();
rollback;
