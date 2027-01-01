-- One tap instead of a code: Face ID, a fingerprint or Windows Hello can stand for both steps.
-- The sign-in service only asks for the face, finger or PIN when it can, and lets anyone who is half signed in add a passkey.
-- So a tap counts only if the function "tap" has checked the signature and the face, finger or PIN itself,
-- and only for a passkey that was confirmed once with a code. Safe to run again.
create table if not exists private.trusted_keys (
  credential uuid primary key, user_id uuid not null references auth.users on delete cascade, added_at timestamptz not null default now());
create table if not exists private.tapped_sessions (
  session_id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  credential uuid not null references private.trusted_keys on delete cascade,
  proof text not null unique, at timestamptz not null default now());
alter table private.trusted_keys enable row level security;
alter table private.tapped_sessions enable row level security;
revoke all on private.trusted_keys, private.tapped_sessions from public, anon, authenticated;

create or replace function private.invited() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join private.invites i on i.email = lower(u.email)
      where u.id = (select auth.uid()) and u.email_confirmed_at is not null)
    and ((select auth.jwt()) ->> 'aal' = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified')
      -- Removing the passkey, or ending the sign-in, ends this at once.
      or exists (select 1 from private.tapped_sessions t
        join auth.webauthn_credentials c on c.id = t.credential and c.user_id = t.user_id
        join auth.sessions s on s.id = t.session_id and s.user_id = t.user_id
        where t.user_id = (select auth.uid()) and t.session_id::text = (select auth.jwt()) ->> 'session_id'))
$$;
-- Lets the page ask whether this sign-in is complete. It answers only about the person asking.
create or replace function public.signed_in_fully() returns boolean language sql stable security invoker set search_path = '' as $$ select private.invited() $$;
revoke all on function public.signed_in_fully() from public, anon;
grant execute on function public.signed_in_fully() to authenticated;
