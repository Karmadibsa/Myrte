begin;
select plan(3);

select ok(
  'completed_plus' = any(enum_range(null::public.session_result_status)::text[]),
  'enum has completed_plus'
);
select ok(
  'rest_decision' = any(enum_range(null::public.session_result_status)::text[]),
  'enum has rest_decision'
);
select is(
  array_length(enum_range(null::public.session_result_status), 1),
  6,
  'session_result_status has the 4 original states and the 2 V2 states'
);

select * from finish();
rollback;
