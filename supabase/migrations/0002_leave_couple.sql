-- Daily Keruv: unlink partners. Dissolves the caller's couple for both partners, deleting
-- its members, invites and shared streak events (cascade). Each device keeps its own
-- local streak. A no-op if the caller is not in a couple.

create function public.leave_couple()
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from couples where id = (select couple_id from members where user_id = uid);
end;
$$;

revoke execute on function public.leave_couple() from public, anon;
grant execute on function public.leave_couple() to authenticated;
