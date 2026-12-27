-- Public landing-page testimonials for 小店賬房.
-- Seeded under the demo account acct.b.20261226155602@example.com.

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_org text not null,
  content text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  sort_order integer not null,
  is_published boolean not null default true,
  owner_email text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (sort_order)
);

alter table public.testimonials enable row level security;

revoke all on table public.testimonials from anon, authenticated;

insert into public.testimonials (
  author_name,
  author_org,
  content,
  rating,
  sort_order,
  is_published,
  owner_email,
  created_by
)
select
  seed.author_name,
  seed.author_org,
  seed.content,
  5,
  seed.sort_order,
  true,
  'acct.b.20261226155602@example.com',
  users.id
from (
  values
    (1, '陳志強', '環球貿易有限公司', '「以前每月對數做到凌晨，用咗CowEASY 後真係慳返好多時間。」'),
    (2, '李文靜', '創科動力有限公司', '「唔識會計都用到，成個流程清晰好多。」'),
    (3, '張偉明', '百佳零售店', '「最有用係銀行自動對帳，唔使再逐筆check。」'),
    (4, '黃佩儀', '美食坊餐飲集團', '「單係庫存追蹤功能已經幫我哋每星期慳咗10個鐘。」'),
    (5, '林志豪', '天域物流有限公司', '「管理多間公司嘅帳目從來未試過咁簡單。」'),
    (6, '何穎怡', '雅風設計工作室', '「專業嘅財務報表幫我喺客戶面前加分不少。」')
) as seed(sort_order, author_name, author_org, content)
left join auth.users as users
  on users.email = 'acct.b.20261226155602@example.com'
on conflict (sort_order) do update
set
  author_name = excluded.author_name,
  author_org = excluded.author_org,
  content = excluded.content,
  rating = excluded.rating,
  is_published = excluded.is_published,
  owner_email = excluded.owner_email,
  created_by = excluded.created_by;

notify pgrst, 'reload schema';
