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
    (1, '梁家輝', '海風貿易行', '「以前月尾對住一堆單據好頭痛，而家影完相就入到帳，夜晚可以早啲收工。」'),
    (2, '周雅文', '晴天設計社', '「我本身唔識做會計，但問一句就知今個月賺幾多，用得好安心。」'),
    (3, '吳俊傑', '巷口便利店', '「銀行月結單同帳目可以對住睇，唔使再自己逐條核對。」'),
    (4, '鄭美玲', '暖心茶餐廳', '「未收錢同報稅日子會提我，唔使再靠記事簿記住。」'),
    (5, '蔡國棟', '迅達物流', '「兩間公司嘅數分開睇，切換好快，唔會撈亂。」'),
    (6, '馮詩涵', '小日子花店', '「報價同發票幾分鐘就出到，客人收到都覺得我哋好正規。」')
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
