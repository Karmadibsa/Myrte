begin;
select plan(5);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000004';
select lives_ok($$select public.create_support_request_idempotent(array['00000000-0000-4000-8000-000000000005'::uuid],'88888888-0000-4000-8000-000000000001'::uuid)$$,'accepted opted-in close friend can receive support request');
select is((select count(*)::int from public.support_requests where requester_user_id=auth.uid()),1,'requester can see own support request');

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000005';
select is((select count(*)::int from public.support_request_recipients where recipient_user_id=auth.uid()),1,'recipient sees addressed support request');
select lives_ok($$select public.respond_support_request((select support_request_id from public.support_request_recipients where recipient_user_id=auth.uid() limit 1),'courage')$$,'recipient responds with predefined reaction');
select is((select response_reaction_key from public.support_request_recipients where recipient_user_id=auth.uid() limit 1),'courage','response stores only predefined key');

select * from finish();
rollback;
