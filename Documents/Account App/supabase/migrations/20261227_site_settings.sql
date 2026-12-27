-- Public brand settings for the accounting web app.
-- Seeded under the demo account acct.b.20261226155602@example.com.

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  owner_email text not null unique,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

revoke all on table public.site_settings from anon, authenticated;

insert into public.site_settings (
  brand_name,
  owner_email,
  created_by
)
select
  'ShopBooks',
  'acct.b.20261226155602@example.com',
  users.id
from auth.users as users
where users.email = 'acct.b.20261226155602@example.com'
on conflict (owner_email) do update
set
  brand_name = excluded.brand_name,
  created_by = excluded.created_by;

notify pgrst, 'reload schema';
