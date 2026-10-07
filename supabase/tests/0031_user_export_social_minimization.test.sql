begin;
select plan(8);

insert into auth.users(id,email)
values
  ('eeeeeeee-1111-4111-8111-111111111111','export-self@myrte.test'),
  ('eeeeeeee-2222-4222-8222-222222222222','export-peer@myrte.test');

insert into public.profiles(user_id,display_name,social_handle,timezone)
values
  (
    'eeeeeeee-1111-4111-8111-111111111111',
    'Export Self',
    'export_self',
    'Europe/Paris'
  ),
  (
    'eeeeeeee-2222-4222-8222-222222222222',
    'Export Peer',
    'export_peer',
    'Europe/Paris'
  );

insert into public.friendships(
  id,requester_user_id,addressee_user_id,status,responded_at
) values (
  'eeeeeeee-0000-4000-8000-000000000001',
  'eeeeeeee-1111-4111-8111-111111111111',
  'eeeeeeee-2222-4222-8222-222222222222',
  'accepted',
  now()
);

insert into public.close_friend_flags(owner_user_id,friend_user_id,enabled)
values (
  'eeeeeeee-1111-4111-8111-111111111111',
  'eeeeeeee-2222-4222-8222-222222222222',
  true
);

insert into public.encouragements(
  sender_user_id,recipient_user_id,quick_reaction_key
) values (
  'eeeeeeee-1111-4111-8111-111111111111',
  'eeeeeeee-2222-4222-8222-222222222222',
  'bravo'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='eeeeeeee-1111-4111-8111-111111111111';

select is(
  public.export_my_data()->>'export_version',
  'myrte-user-export-v3',
  'personal export schema is version 3'
);

select ok(
  public.export_my_data() ? 'sessions',
  'personal export still includes own sessions'
);

select ok(
  not (public.export_my_data() ? 'push_subscriptions'),
  'Push subscription secrets remain excluded'
);

select ok(
  public.export_my_data()::text not like
    '%eeeeeeee-2222-4222-8222-222222222222%',
  'peer internal auth UUID is absent from export'
);

select ok(
  public.export_my_data()::text like '%export_peer%',
  'peer social handle is used instead of auth UUID'
);

select is(
  public.export_my_data()
    ->'friendships'->0->>'direction',
  'outgoing',
  'friendship direction is preserved'
);

select is(
  public.export_my_data()
    ->'encouragements'->0->>'direction',
  'sent',
  'social interaction direction is preserved'
);

select ok(
  public.export_my_data()::text not like '%p256dh%'
  and public.export_my_data()::text not like '%endpoint%'
  and public.export_my_data()::text not like '%"auth"%',
  'Push endpoint and cryptographic fields are absent'
);

select * from finish();
rollback;
