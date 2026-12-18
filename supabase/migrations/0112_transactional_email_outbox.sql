begin;

-- CDC V2 §16.1 : e-mails transactionnels 2 à 4 (invitation au Cercle, ouverture d'un jalon
-- d'étude, notification « Bug ou idée ? » à l'administrateur). L'envoi est fait par la
-- fonction serveur `send-emails` (Resend) ; la base ne garde qu'une file d'attente minimale.
-- Aucune adresse n'est copiée sauf celle d'un proche invité, effacée dès l'envoi.

create table if not exists private.email_outbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('circle_invite', 'study_milestone', 'feedback_admin')),
  user_id uuid references auth.users(id) on delete cascade,
  to_email text check (to_email is null or char_length(to_email) <= 254),
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  attempts integer not null default 0,
  claim_token uuid,
  claimed_at timestamptz,
  not_before timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists email_outbox_due_idx
  on private.email_outbox (not_before)
  where status in ('pending', 'sending');
create index if not exists email_outbox_user_kind_idx
  on private.email_outbox (user_id, kind, created_at);

alter table private.email_outbox enable row level security;
alter table private.email_outbox force row level security;
revoke all on table private.email_outbox from public, anon, authenticated;

-- E-mail 2 : invitation au Cercle, à la demande explicite de la personne.
-- Le jeton vient d'être créé par `create_friend_invite` ; on vérifie qu'il est bien le sien.
create or replace function public.queue_circle_invite_email(p_token text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public, private, extensions
as $$
declare
  v_uid uuid:=auth.uid();
  v_email text:=lower(trim(coalesce(p_email,'')));
  v_name text;
  v_valid boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode='28000';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email)>254 then
    raise exception 'invalid_invite_email' using errcode='22023';
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_invite_token' using errcode='22023';
  end if;

  select exists(
    select 1 from private.invite_tokens t
    where t.creator_user_id=v_uid
      and t.token_hash=private.hash_invite_token(p_token)
      and t.expires_at>now()
      and t.revoked_at is null
      and t.used_count<t.max_uses
  ) into v_valid;
  if not v_valid then
    raise exception 'invite_not_found' using errcode='P0002';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('invite_email:'||v_uid::text,0));
  if (select count(*) from private.email_outbox o
      where o.user_id=v_uid and o.kind='circle_invite'
        and o.created_at>now()-interval '24 hours')>=5 then
    raise exception 'invite_email_rate_limited' using errcode='54000';
  end if;

  select p.display_name into v_name from public.profiles p where p.user_id=v_uid;

  insert into private.email_outbox(kind,user_id,to_email,payload,idempotency_key)
  values (
    'circle_invite',v_uid,v_email,
    jsonb_build_object('inviter_name',coalesce(v_name,'Un proche'),'token',p_token),
    'invite:'||encode(extensions.digest(p_token||v_email,'sha256'),'hex')
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object('queued',true);
end;
$$;

revoke all on function public.queue_circle_invite_email(text,text) from public, anon, authenticated;
grant execute on function public.queue_circle_invite_email(text,text) to authenticated;

-- E-mail 4 : chaque retour « Bug ou idée ? » prévient l'administrateur (adresse en config serveur).
create or replace function private.enqueue_feedback_admin_email()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  insert into private.email_outbox(kind,payload,idempotency_key)
  values (
    'feedback_admin',
    jsonb_build_object(
      'kind',new.kind,'severity',new.severity,'route_path',new.route_path,
      'category',new.category,'summary',left(new.summary,300)
    ),
    'feedback:'||new.id::text
  )
  on conflict (idempotency_key) do nothing;
  return new;
end;
$$;
revoke all on function private.enqueue_feedback_admin_email() from public, anon, authenticated;

drop trigger if exists feedback_reports_admin_email on public.feedback_reports;
create trigger feedback_reports_admin_email
  after insert on public.feedback_reports
  for each row execute function private.enqueue_feedback_admin_email();

-- E-mail 3 : ouverture d'un jalon d'étude, uniquement pour les participants consentants
-- qui n'ont pas ouvert l'application depuis l'ouverture de la fenêtre. Un seul par jalon.
create or replace function public.enqueue_study_milestone_emails()
returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_today date:=private.study_today();
  v_count integer:=0;
  v_p private.study_participants;
  v_due jsonb;
  v_window_start date;
  v_rows integer;
begin
  for v_p in
    select * from private.study_participants sp
    where sp.user_id is not null
      and sp.withdrawn_at is null
      and sp.research_data_allowed
  loop
    v_due:=private.study_due_questionnaire(v_p,v_today);
    continue when v_due is null;
    continue when v_due->>'milestone'='J0';
    v_window_start:=(v_due->>'available_until')::date-4;
    continue when v_p.last_seen_on is not null and v_p.last_seen_on>=v_window_start;
    insert into private.email_outbox(kind,user_id,payload,idempotency_key)
    values (
      'study_milestone',v_p.user_id,
      jsonb_build_object('milestone',v_due->>'milestone','available_until',v_due->>'available_until'),
      'study:'||v_p.id::text||':'||(v_due->>'milestone')
    )
    on conflict (idempotency_key) do nothing;
    get diagnostics v_rows = row_count;
    v_count:=v_count+v_rows;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.enqueue_study_milestone_emails() from public, anon, authenticated;
grant execute on function public.enqueue_study_milestone_emails() to service_role;

-- Worker : réserve les e-mails dus. L'adresse d'un participant est lue ici, jamais copiée.
create or replace function public.claim_email_outbox(p_limit integer default 20)
returns table(
  email_id uuid,
  claim_token uuid,
  kind text,
  recipient text,
  payload jsonb
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if p_limit is null or p_limit<1 or p_limit>100 then
    raise exception 'invalid_limit' using errcode='22023';
  end if;

  -- Un jalon n'est plus utile si la personne s'est retirée ou a répondu entre-temps.
  update private.email_outbox o
  set status='cancelled',to_email=null,payload='{}'::jsonb
  where o.status='pending' and o.kind='study_milestone'
    and not exists (
      select 1 from private.study_participants sp
      where sp.user_id=o.user_id and sp.withdrawn_at is null and sp.research_data_allowed
        and not exists (
          select 1 from private.study_questionnaire_responses r
          where r.study_participant_id=sp.id and r.milestone=o.payload->>'milestone'
        )
    );

  return query
  with due as (
    select o.id from private.email_outbox o
    where (o.status='pending' and o.not_before<=now())
       or (o.status='sending' and o.claimed_at<now()-interval '10 minutes')
    order by o.created_at
    limit p_limit
    for update skip locked
  ), upd as (
    update private.email_outbox o
    set status='sending',claim_token=gen_random_uuid(),claimed_at=now()
    from due where o.id=due.id
    returning o.*
  )
  select u.id,u.claim_token,u.kind,
    case when u.kind='study_milestone'
      then (select au.email::text from auth.users au where au.id=u.user_id)
      else u.to_email end,
    u.payload
  from upd u;
end;
$$;
revoke all on function public.claim_email_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_email_outbox(integer) to service_role;

create or replace function public.complete_email_outbox(
  p_email_id uuid,
  p_claim_token uuid,
  p_success boolean,
  p_error_code text default null,
  p_retryable boolean default false
)
returns text
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_row private.email_outbox;
  v_status text;
begin
  select * into v_row from private.email_outbox o
  where o.id=p_email_id and o.claim_token=p_claim_token and o.status='sending'
  for update;
  if not found then
    return 'stale';
  end if;

  if p_success then
    v_status:='sent';
  elsif p_retryable and v_row.attempts+1<5 then
    v_status:='pending';
  else
    v_status:='failed';
  end if;

  update private.email_outbox
  set status=v_status,
      attempts=attempts+1,
      claim_token=null,
      last_error=left(p_error_code,60),
      not_before=case when v_status='pending'
        then now()+make_interval(mins=>5*(attempts+1)) else not_before end,
      sent_at=case when v_status='sent' then now() else null end,
      -- Plus aucune adresse ni jeton conservé une fois l'e-mail traité.
      to_email=case when v_status='pending' then to_email else null end,
      payload=case when v_status='pending' then payload else payload-'token' end
  where id=v_row.id;
  return v_status;
end;
$$;
revoke all on function public.complete_email_outbox(uuid,uuid,boolean,text,boolean) from public, anon, authenticated;
grant execute on function public.complete_email_outbox(uuid,uuid,boolean,text,boolean) to service_role;

commit;
