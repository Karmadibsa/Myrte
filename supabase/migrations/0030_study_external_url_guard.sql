begin;

alter table private.study_actions
  add constraint study_actions_external_url_https
  check (
    external_url is null
    or (
      length(external_url) between 1 and 2048
      and external_url like 'https://%'
      and external_url !~ '[[:space:][:cntrl:]]'
    )
  );

commit;
