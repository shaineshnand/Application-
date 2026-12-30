create table public.decisions (
 reference text primary key check(reference='001'),
 decision text not null check(decision in ('approved','interview','time')),
 decided_at timestamptz not null default now(),
 provider_id text
);
alter table public.decisions enable row level security;
revoke all on public.decisions from anon, authenticated;
grant select,insert,update(provider_id) on public.decisions to service_role;

create table public.decision_limit (
 reference text primary key, window_start timestamptz not null, attempts int not null
);
alter table public.decision_limit enable row level security;
revoke all on public.decision_limit from anon, authenticated;
grant select,insert,update on public.decision_limit to service_role;

create function public.submit_decision(choice text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare n int; saved decisions; fresh boolean;
begin
 insert into decision_limit as l values ('001',now(),1)
 on conflict(reference) do update set
 attempts=case when l.window_start<=now()-interval '1 minute' then 1 else l.attempts+1 end,
 window_start=case when l.window_start<=now()-interval '1 minute' then now() else l.window_start end
 returning attempts into n;
 if n>6 then return '{"limited":true}'::jsonb; end if;
 insert into decisions(reference,decision) values('001',choice)
 on conflict do nothing returning * into saved;
 fresh:=found;
 if not fresh then select * into strict saved from decisions where reference='001'; end if;
 return to_jsonb(saved)||jsonb_build_object('fresh',fresh);
end; $$;
revoke execute on function public.submit_decision(text) from public,anon,authenticated;
grant execute on function public.submit_decision(text) to service_role;
