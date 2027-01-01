-- Manager360 backend. The server only ever holds sealed text: it can't read a name, a note or a number.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Who may use the site. Add an address to let another manager in; each person still sees only their own rows.
create table private.invites (email text primary key check (email = lower(email)), added_at timestamptz not null default now());
alter table private.invites enable row level security;

create function private.invited() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join private.invites i on i.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null)
$$;
revoke all on function private.invited() from public;
grant usage on schema private to authenticated;
grant execute on function private.invited() to authenticated;

-- The current sealed records. rev goes up by one on every save, so two devices can't overwrite each other.
create table public.vaults (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  rev integer not null default 1 check (rev > 0),
  box text not null check (octet_length(box) between 50 and 8000000),
  device text not null default '' check (length(device) <= 60),
  updated_at timestamptz not null default now());

-- Earlier sealed copies. hourly and daily ones are made here by the database, named ones by the person.
create table public.versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  rev integer not null, kind text not null check (kind in ('hourly', 'daily', 'named')),
  name text not null default '' check (length(name) <= 80),
  box text not null check (octet_length(box) between 50 and 8000000),
  saved_at timestamptz not null default now(), created_at timestamptz not null default now());
create index versions_by_person on public.versions (user_id, saved_at desc);

-- Optional reminders: how many things are due on each date, and nothing about what they are.
create table public.reminders (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  enabled boolean not null default false, hour smallint not null default 8 check (hour between 0 and 23),
  tz text not null default 'UTC' check (length(tz) <= 64),
  days jsonb not null default '{}' check (jsonb_typeof(days) = 'object' and octet_length(days::text) <= 8000),
  last_sent date, updated_at timestamptz not null default now());

create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  p256dh text not null check (length(p256dh) <= 200), auth text not null check (length(auth) <= 100),
  device text not null default '' check (length(device) <= 60), created_at timestamptz not null default now());
create index push_by_person on public.push_devices (user_id);

-- Everyone sees their own rows only, and only while they are invited.
alter table public.vaults enable row level security;
alter table public.versions enable row level security;
alter table public.reminders enable row level security;
alter table public.push_devices enable row level security;
revoke all on public.vaults, public.versions, public.reminders, public.push_devices from anon, authenticated;
grant select, insert, update, delete on public.vaults to authenticated;
grant select, insert, delete on public.versions to authenticated;
grant select, insert, delete on public.reminders, public.push_devices to authenticated;
grant update (enabled, hour, tz, days) on public.reminders to authenticated;
create policy own on public.vaults for all to authenticated
  using ((select auth.uid()) = user_id and (select private.invited())) with check ((select auth.uid()) = user_id and (select private.invited()));
create policy own_read on public.versions for select to authenticated using ((select auth.uid()) = user_id and (select private.invited()));
create policy own_name on public.versions for insert to authenticated with check ((select auth.uid()) = user_id and kind = 'named' and (select private.invited()));
create policy own_drop on public.versions for delete to authenticated using ((select auth.uid()) = user_id and (select private.invited()));
create policy own on public.reminders for all to authenticated
  using ((select auth.uid()) = user_id and (select private.invited())) with check ((select auth.uid()) = user_id and (select private.invited()));
create policy own on public.push_devices for all to authenticated
  using ((select auth.uid()) = user_id and (select private.invited())) with check ((select auth.uid()) = user_id and (select private.invited()));

-- Every save is checked and dated here, and the copy it replaces is kept about once an hour.
create function private.on_save() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id or new.rev <> old.rev + 1 then raise exception 'changed elsewhere' using errcode = '40001'; end if;
    if not exists (select 1 from public.versions v where v.user_id = old.user_id and v.kind = 'hourly' and v.created_at > now() - interval '1 hour')
       and not exists (select 1 from public.versions v where v.user_id = old.user_id and v.kind <> 'named' and v.saved_at = old.updated_at) then
      insert into public.versions (user_id, rev, kind, box, saved_at) values (old.user_id, old.rev, 'hourly', old.box, old.updated_at);
    end if;
  else
    new.rev := 1;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger on_save before insert or update on public.vaults for each row execute function private.on_save();

-- Every night, with every browser closed: keep the day's copy, then thin out the old ones.
-- Kept: two days of hourly copies, a daily one for 30 days, a weekly one for half a year, a monthly one for two years.
create function private.nightly() returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.versions (user_id, rev, kind, box, saved_at)
    select user_id, rev, 'daily', box, updated_at from public.vaults v
    where not exists (select 1 from public.versions x where x.user_id = v.user_id and x.kind = 'daily' and x.rev = v.rev and x.saved_at = v.updated_at);
  delete from public.versions where kind = 'hourly' and created_at < now() - interval '2 days';
  delete from public.versions d using (
    select id, saved_at,
      row_number() over (partition by user_id, date_trunc('week', saved_at) order by saved_at desc) as in_week,
      row_number() over (partition by user_id, date_trunc('month', saved_at) order by saved_at desc) as in_month,
      row_number() over (partition by user_id order by saved_at desc) as newest
    from public.versions where kind = 'daily') k
  where d.id = k.id and k.newest > 1 and not (
    k.saved_at > now() - interval '30 days'
    or (k.in_week = 1 and k.saved_at > now() - interval '26 weeks')
    or (k.in_month = 1 and k.saved_at > now() - interval '2 years'));
end $$;

-- Reminders. The function makes its own push keys the first time it runs, and they stay in this private table.
create table private.push_config (id boolean primary key default true check (id), url text not null, run_key text not null default encode(extensions.gen_random_bytes(32), 'hex'), public_key text, private_key text);
alter table private.push_config enable row level security;
create function private.local_now(tz text) returns timestamp language plpgsql stable set search_path = '' as $$
begin return now() at time zone tz; exception when invalid_parameter_value then return now() at time zone 'UTC'; end $$;
create function private.due() returns table (user_id uuid, n integer, today date) language sql stable security definer set search_path = '' as $$
  select r.user_id, (r.days ->> t.d::text)::integer, t.d
  from public.reminders r cross join lateral (select private.local_now(r.tz) as at, private.local_now(r.tz)::date as d) t
  where r.enabled and extract(hour from t.at) between r.hour and r.hour + 2 and r.last_sent is distinct from t.d
    and (r.days ->> t.d::text) ~ '^[0-9]{1,3}$' and (r.days ->> t.d::text)::integer > 0
    and exists (select 1 from public.push_devices p where p.user_id = r.user_id)
$$;
create function private.remind() returns void language plpgsql security definer set search_path = '' as $$
declare c private.push_config;
begin
  if not exists (select 1 from private.due()) then return; end if;
  select * into c from private.push_config; if c.url is null then return; end if;
  perform net.http_post(url := c.url, body := '{"do":"run"}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-run-key', c.run_key), timeout_milliseconds := 20000);
end $$;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.invited() to authenticated;

select cron.schedule('manager360-nightly', '20 1 * * *', 'select private.nightly()');
select cron.schedule('manager360-remind', '*/15 * * * *', 'select private.remind()');
