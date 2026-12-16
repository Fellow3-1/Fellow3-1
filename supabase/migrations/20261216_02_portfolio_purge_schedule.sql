-- Retention is part of the site's privacy promise, so do not silently skip
-- the cleanup schedule. This migration intentionally fails if pg_cron cannot be
-- installed or scheduled; use an equivalent monitored external scheduler first
-- on environments where pg_cron is unavailable.

create extension if not exists pg_cron;

do $$
declare
  scheduled_job bigint;
begin
  perform cron.unschedule('portfolio-purge-read');

  select cron.schedule(
    'portfolio-purge-read',
    '0 3 * * *',
    'select public.portfolio_purge_read()'
  ) into scheduled_job;

  if scheduled_job is null then
    raise exception 'could not schedule portfolio message retention purge';
  end if;
end;
$$;
