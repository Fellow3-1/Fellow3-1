-- Restrict the SECURITY DEFINER purge routine to its owner/scheduler and reject
-- retention values that could turn a routine purge into an immediate wipe.
-- Apply after 20261124_message_hardening.sql.

create or replace function public.portfolio_purge_read(
  read_retention interval default interval '30 days',
  unread_retention interval default interval '90 days'
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  removed integer;
begin
  if read_retention is null or unread_retention is null
     or read_retention < interval '0'
     or unread_retention < interval '0' then
    raise exception 'retention intervals must be non-negative'
      using errcode = '22023';
  end if;

  delete from public.portfolio_messages
  where (read_at is not null and read_at < now() - read_retention)
     or (read_at is null and created_at < now() - unread_retention);

  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- PostgreSQL grants EXECUTE on new functions to PUBLIC by default. The cron job
-- runs as the role that schedules it; the function owner can also execute it.
revoke all on function public.portfolio_purge_read(interval, interval)
  from public, anon, authenticated;
