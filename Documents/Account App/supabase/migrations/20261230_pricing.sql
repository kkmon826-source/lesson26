-- Public pricing copy for ShopBooks.
-- Seeded under the demo account acct.b.20261226155602@example.com.

create table if not exists public.pricing_section (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null,
  title text not null,
  intro text not null,
  cancel_note text not null,
  trial_days integer not null default 14,
  owner_email text not null unique,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.pricing_plans (
  id uuid primary key default gen_random_uuid(),
  plan_key text not null unique,
  name text not null,
  price_label text not null,
  price_hkd numeric(10, 2) not null,
  period_label text not null,
  features jsonb not null,
  cta_label text not null,
  featured boolean not null default false,
  sort_order integer not null unique,
  is_published boolean not null default true,
  owner_email text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.pricing_section enable row level security;
alter table public.pricing_plans enable row level security;

revoke all on table public.pricing_section from anon, authenticated;
revoke all on table public.pricing_plans from anon, authenticated;

insert into public.pricing_section (
  eyebrow,
  title,
  intro,
  cancel_note,
  trial_days,
  owner_email,
  created_by
)
select
  '收費',
  '先試 14 天，啱用先至訂。',
  '新公司免費試用 14 天。之後月費 HKD 69，或者年費 HKD 690。隨時可以取消訂閱，取消後已付時段完結前仍可繼續用。',
  '你可以隨時取消。取消之後唔會再開下一期，但已開始嘅試用或付費時段完結前仍然可以用。',
  14,
  'acct.b.20261226155602@example.com',
  users.id
from auth.users as users
where users.email = 'acct.b.20261226155602@example.com'
on conflict (owner_email) do update
set
  eyebrow = excluded.eyebrow,
  title = excluded.title,
  intro = excluded.intro,
  cancel_note = excluded.cancel_note,
  trial_days = excluded.trial_days,
  created_by = excluded.created_by;

insert into public.pricing_plans (
  plan_key,
  name,
  price_label,
  price_hkd,
  period_label,
  features,
  cta_label,
  featured,
  sort_order,
  is_published,
  owner_email,
  created_by
)
select
  seed.plan_key,
  seed.name,
  seed.price_label,
  seed.price_hkd,
  seed.period_label,
  seed.features::jsonb,
  seed.cta_label,
  seed.featured,
  seed.sort_order,
  true,
  'acct.b.20261226155602@example.com',
  users.id
from (
  values
    (
      'trial',
      '試用',
      '免費',
      0,
      '14 天',
      '["影相入帳、問數、報價同發票", "唔使預先綁定收費計劃", "試用期間可以隨時取消"]',
      '開始 14 天試用',
      false,
      1
    ),
    (
      'monthly',
      '月費',
      'HKD 69',
      69,
      '每個月',
      '["全部記帳功能", "一間公司一個訂閱", "隨時取消，唔使等合約期"]',
      '選擇月費',
      false,
      2
    ),
    (
      'yearly',
      '年費',
      'HKD 690',
      690,
      '每年，等於月費兩個月免費',
      '["同月費一樣嘅全部功能", "一次過用足一年", "隨時取消，已付時段用到完"]',
      '選擇年費',
      true,
      3
    )
) as seed(plan_key, name, price_label, price_hkd, period_label, features, cta_label, featured, sort_order)
left join auth.users as users
  on users.email = 'acct.b.20261226155602@example.com'
on conflict (plan_key) do update
set
  name = excluded.name,
  price_label = excluded.price_label,
  price_hkd = excluded.price_hkd,
  period_label = excluded.period_label,
  features = excluded.features,
  cta_label = excluded.cta_label,
  featured = excluded.featured,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published,
  owner_email = excluded.owner_email,
  created_by = excluded.created_by;

notify pgrst, 'reload schema';
