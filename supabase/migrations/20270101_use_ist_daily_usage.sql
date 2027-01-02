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
