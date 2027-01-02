create table if not exists public.daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  operation text not null check (operation in ('ask', 'predictions', 'milan', 'calculate')),
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date, operation)
);

alter table public.profiles
  add column if not exists daily_chat_limit integer not null default 5
  check (daily_chat_limit >= 0);

alter table public.profiles
  add column if not exists subscription_tier text not null default 'free';

create table if not exists public.query_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  question text,
  language text,
  request_payload jsonb,
  response_payload jsonb,
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chart_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chat_sessions
  add column if not exists messages jsonb not null default '[]'::jsonb,
  add column if not exists language text,
  add column if not exists chart_data jsonb;

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.daily_usage enable row level security;
alter table public.query_history enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

create policy "Users read own usage" on public.daily_usage
  for select using ((select auth.uid()) = user_id);
create policy "Users read own query history" on public.query_history
  for select using ((select auth.uid()) = user_id);
create policy "Users insert own query history" on public.query_history
  for insert with check ((select auth.uid()) = user_id);
create policy "Users read own chat sessions" on public.chat_sessions
  for select using ((select auth.uid()) = user_id);
create policy "Users insert own chat sessions" on public.chat_sessions
  for insert with check ((select auth.uid()) = user_id);
create policy "Users update own chat sessions" on public.chat_sessions
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own chat sessions" on public.chat_sessions
  for delete using ((select auth.uid()) = user_id);
create policy "Users delete own query history" on public.query_history
  for delete using ((select auth.uid()) = user_id);
create policy "Users read own chat messages" on public.chat_messages
  for select using ((select auth.uid()) = user_id);
create policy "Users insert own chat messages" on public.chat_messages
  for insert with check ((select auth.uid()) = user_id);

create or replace function public.consume_daily_limit(
  p_operation text,
  p_limit integer
)
returns table(allowed boolean, remaining integer, request_count integer)
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_count integer;
  v_limit integer := p_limit;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_operation = 'ask' then
    select coalesce(p.daily_chat_limit, p_limit)
    into v_limit
    from public.profiles p
    where p.id = v_user_id;

    if v_limit is null then
      v_limit := p_limit;
    end if;
  end if;

  insert into public.daily_usage(user_id, usage_date, operation, request_count)
  values (v_user_id, v_today, p_operation, 0)
  on conflict (user_id, usage_date, operation) do nothing;

  insert into public.daily_usage(user_id, usage_date, operation, request_count)
  values (v_user_id, v_today, p_operation, 1)
  on conflict (user_id, usage_date, operation)
  do update set request_count = public.daily_usage.request_count + 1
  where public.daily_usage.request_count < v_limit
  returning public.daily_usage.request_count into v_count;

  if v_count is null then
    select request_count into v_count
    from public.daily_usage
    where user_id = v_user_id and usage_date = v_today and operation = p_operation;
    return query select false, 0, v_count;
  end if;

  return query select true, greatest(v_limit - v_count, 0), v_count;
end;
$$;

revoke all on function public.consume_daily_limit(text, integer) from public;
grant execute on function public.consume_daily_limit(text, integer) to authenticated;
