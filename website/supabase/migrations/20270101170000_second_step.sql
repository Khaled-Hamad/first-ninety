-- The second step, enforced here and not only by the page.
-- Every rule on every table asks private.invited(). It now also wants a code from the phone ("aal2") from anyone who switched the second step on.
-- People who haven't switched it on notice nothing. Safe to run again.
create or replace function private.invited() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join private.invites i on i.email = lower(u.email)
      where u.id = (select auth.uid()) and u.email_confirmed_at is not null)
    and ((select auth.jwt()) ->> 'aal' = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified'))
$$;
