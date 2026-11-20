begin;
select plan(2);

select has_table('public', 'profiles', 'profiles table exists');
select policies_are(
  'public',
  'profiles',
  array['profiles_owner_select','profiles_owner_insert','profiles_owner_update','profiles_owner_delete'],
  'profiles owner policies are declared'
);

select * from finish();
rollback;
