-- ShopBooks subscriptions: 14-day trial, monthly HKD 69, yearly HKD 690.
-- Cancel anytime; paid access continues until the current period ends.

create table if not exists public.company_subscriptions (
  company_id uuid primary key references public.companies (id) on delete cascade,
  status text not null check (status in ('trialing', 'active', 'canceled', 'expired')),
  plan text check (plan in ('monthly', 'yearly')),
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  amount_hkd numeric(10, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  actor_id uuid references auth.users (id),
  event_type text not null,
  plan text,
  amount_hkd numeric(10, 2),
  note text,
  created_at timestamptz not null default now()
);

alter table public.company_subscriptions enable row level security;
alter table public.subscription_events enable row level security;

revoke all on table public.company_subscriptions from anon, authenticated;
revoke all on table public.subscription_events from anon, authenticated;

insert into public.company_subscriptions (
  company_id,
  status,
  trial_started_at,
  trial_ends_at
)
select
  companies.id,
  'trialing',
  now(),
  now() + interval '14 days'
from public.companies
on conflict (company_id) do nothing;

update public.site_pages
set
  updated_label = '最後更新：2026年12月30日',
  sections = sections || '[
    {"heading":"6. 收費、試用同取消","body":"新公司可享 14 天免費試用。試用完之後，月費係 HKD 69，年費係 HKD 690。你可以隨時取消訂閱；取消後，已開始嘅付費時段完結前仍可繼續使用，之後就唔會再收費。"}
  ]'::jsonb
where slug = 'terms'
  and owner_email = 'acct.b.20261226155602@example.com'
  and not exists (
    select 1
    from jsonb_array_elements(sections) as section
    where section->>'heading' = '6. 收費、試用同取消'
  );

notify pgrst, 'reload schema';
