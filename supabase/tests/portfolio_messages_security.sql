-- Run in the Supabase SQL editor as a database administrator after applying
-- all migrations. This is read-only apart from calling the purge routine with
-- invalid arguments; that call must fail before it can delete any rows.

do $$
declare
  purge_function regprocedure := 'public.portfolio_purge_read(interval,interval)'::regprocedure;
  rejected boolean := false;
begin
  if has_function_privilege('anon', purge_function, 'EXECUTE') then
    raise exception 'anon must not be able to execute portfolio_purge_read';
  end if;

  if has_function_privilege('authenticated', purge_function, 'EXECUTE') then
    raise exception 'authenticated must not be able to execute portfolio_purge_read';
  end if;

  begin
    perform public.portfolio_purge_read(interval '-1 second', interval '90 days');
  exception when sqlstate '22023' then
    rejected := true;
  end;

  if not rejected then
    raise exception 'negative retention must be rejected';
  end if;

  if not exists (
    select 1 from cron.job where jobname = 'portfolio-purge-read'
  ) then
    raise exception 'portfolio-purge-read cron job is missing';
  end if;
end;
$$;
