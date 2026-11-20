begin;
select plan(16);

select ok(has_table_privilege('authenticated','public.profiles','SELECT'),'authenticated can read own profile through RLS');
select ok(not has_table_privilege('authenticated','public.profiles','INSERT'),'profile insert requires onboarding RPC');
select ok(not has_table_privilege('authenticated','public.profiles','UPDATE'),'profile update requires settings RPC');
select ok(not has_table_privilege('authenticated','public.profiles','DELETE'),'profile delete is not a direct client mutation');

select ok(has_table_privilege('authenticated','public.practice_profiles','SELECT'),'authenticated can read own practice profile');
select ok(not has_table_privilege('authenticated','public.practice_profiles','INSERT'),'practice profile insert requires onboarding RPC');
select ok(not has_table_privilege('authenticated','public.practice_profiles','UPDATE'),'practice profile update requires settings RPC');
select ok(not has_table_privilege('authenticated','public.practice_profiles','DELETE'),'practice profile delete is not a direct client mutation');

select ok(not has_table_privilege('authenticated','public.close_friend_flags','SELECT'),'close-friend flags cannot be selected directly');
select ok(not has_table_privilege('authenticated','public.close_friend_flags','INSERT'),'close-friend insert requires RPC');
select ok(not has_table_privilege('authenticated','public.close_friend_flags','UPDATE'),'close-friend update requires RPC');
select ok(not has_table_privilege('authenticated','public.close_friend_flags','DELETE'),'close-friend delete requires RPC');

select ok(not has_table_privilege('authenticated','public.user_blocks','SELECT'),'own block list cannot be selected directly');
select ok(not has_table_privilege('authenticated','public.user_blocks','INSERT'),'block insert requires RPC');
select ok(not has_table_privilege('authenticated','public.user_blocks','DELETE'),'unblock requires RPC');

select ok(
  has_function_privilege('authenticated','public.block_user(uuid)','EXECUTE')
  and has_function_privilege('authenticated','public.unblock_user(uuid)','EXECUTE')
  and has_function_privilege('authenticated','public.set_close_friend(uuid,boolean)','EXECUTE'),
  'guarded social mutation RPCs remain executable'
);

select * from finish();
rollback;
