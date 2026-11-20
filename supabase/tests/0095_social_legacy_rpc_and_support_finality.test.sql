begin;
select plan(9);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.send_encouragement(uuid,text,uuid)',
    'EXECUTE'
  ),
  'legacy non-idempotent encouragement RPC is not executable'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.create_support_request(uuid[])',
    'EXECUTE'
  ),
  'legacy support-request RPC is not executable'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.send_encouragement_idempotent(uuid,text,uuid,uuid)',
    'EXECUTE'
  ),
  'idempotent encouragement RPC remains executable'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.create_support_request_idempotent(uuid[],uuid)',
    'EXECUTE'
  ),
  'idempotent support-request RPC remains executable'
);

select ok(
  position(
    'FOR UPDATE' in upper(
      pg_get_functiondef(
        'public.respond_support_request(uuid,text)'::regprocedure
      )
    )
  ) > 0,
  'support response locks request state before finality decision'
);

select ok(
  position(
    'FOR UPDATE' in upper(
      pg_get_functiondef(
        'public.close_support_request(uuid)'::regprocedure
      )
    )
  ) > 0,
  'support close locks request state'
);

insert into auth.users(id,email) values
('aaaaaaaa-6060-4060-8060-aaaaaaaaaaaa','support-lock-owner@myrte.test'),
('bbbbbbbb-6060-4060-8060-bbbbbbbbbbbb','support-lock-recipient@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-6060-4060-8060-aaaaaaaaaaaa','Support Lock Owner','support_lock_owner'),
('bbbbbbbb-6060-4060-8060-bbbbbbbbbbbb','Support Lock Recipient','support_lock_recipient');

insert into public.support_requests(
  id,requester_user_id
) values (
  'cccccccc-6060-4060-8060-cccccccccccc',
  'aaaaaaaa-6060-4060-8060-aaaaaaaaaaaa'
);

insert into public.support_request_recipients(
  support_request_id,recipient_user_id
) values (
  'cccccccc-6060-4060-8060-cccccccccccc',
  'bbbbbbbb-6060-4060-8060-bbbbbbbbbbbb'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-6060-4060-8060-aaaaaaaaaaaa';

select lives_ok(
  $$select public.close_support_request(
    'cccccccc-6060-4060-8060-cccccccccccc'::uuid
  )$$,
  'requester can close request'
);

select lives_ok(
  $$select public.close_support_request(
    'cccccccc-6060-4060-8060-cccccccccccc'::uuid
  )$$,
  'closing request is idempotent'
);

set local request.jwt.claim.sub='bbbbbbbb-6060-4060-8060-bbbbbbbbbbbb';

select throws_ok(
  $$select public.respond_support_request(
    'cccccccc-6060-4060-8060-cccccccccccc'::uuid,
    'bravo'
  )$$,
  '23514',
  'support_request_closed',
  'new response cannot be recorded after close'
);

select * from finish();
rollback;
