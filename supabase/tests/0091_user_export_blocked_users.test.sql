begin;
select plan(7);

insert into auth.users(id,email) values
('aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa','export-block-owner@myrte.test'),
('bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb','export-block-target@myrte.test'),
('cccccccc-2020-4020-8020-cccccccccccc','export-block-incoming@myrte.test');

insert into public.profiles(user_id,display_name,social_handle) values
('aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa','Export Block Owner','export_block_owner'),
('bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb','Export Block Target','export_block_target'),
('cccccccc-2020-4020-8020-cccccccccccc','Export Block Incoming','export_block_incoming');

insert into public.user_blocks(blocker_user_id,blocked_user_id,created_at) values
(
  'aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa',
  'bbbbbbbb-2020-4020-8020-bbbbbbbbbbbb',
  now()-interval '2 minutes'
),
(
  'cccccccc-2020-4020-8020-cccccccccccc',
  'aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa',
  now()-interval '1 minute'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='aaaaaaaa-2020-4020-8020-aaaaaaaaaaaa';

select is(
  public.export_my_data()->>'export_version',
  'myrte-user-export-v4',
  'personal export schema is version 4'
);

select ok(
  public.export_my_data() ? 'blocked_users',
  'personal export contains caller-created blocks'
);

select is(
  jsonb_array_length(public.export_my_data()->'blocked_users'),
  1,
  'personal export contains only outgoing blocks'
);

select is(
  public.export_my_data()->'blocked_users'->0->>'peer_display_name',
  'Export Block Target',
  'outgoing blocked peer is identified for the caller export'
);

select is(
  public.export_my_data()->'blocked_users'->0->>'peer_social_handle',
  'export_block_target',
  'outgoing blocked peer handle is included consistently with other social export sections'
);

select ok(
  (public.export_my_data()->'blocked_users'->0) ? 'blocked_at',
  'block timestamp is exported'
);

select ok(
  public.export_my_data()::text not like '%Export Block Incoming%',
  'personal export never reveals who blocked the caller'
);

select * from finish();
rollback;
