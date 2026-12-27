-- Homepage pain-point copy for ShopBooks.
-- Seeded under the demo account acct.b.20261226155602@example.com.

create table if not exists public.pain_section (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null,
  title text not null,
  intro text not null,
  cta_title text not null,
  cta_body text not null,
  owner_email text not null unique,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.pain_points (
  id uuid primary key default gen_random_uuid(),
  mark text not null,
  title text not null,
  body text not null,
  sort_order integer not null unique,
  is_published boolean not null default true,
  owner_email text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.pain_section enable row level security;
alter table public.pain_points enable row level security;

revoke all on table public.pain_section from anon, authenticated;
revoke all on table public.pain_points from anon, authenticated;

insert into public.pain_section (
  eyebrow,
  title,
  intro,
  cta_title,
  cta_body,
  owner_email,
  created_by
)
select
  '小店日常',
  '呢啲麻煩，係咪你每個禮拜都遇到？',
  '唔係唔想理，係張張單、筆筆數都散開。拖到月尾先一次過執，人已經好攰。',
  '如果以上有一句講中你，就唔好再拖到月尾。',
  '影完張單就入到數。想知仲有幾多錢，直接問就得。',
  'acct.b.20261226155602@example.com',
  users.id
from auth.users as users
where users.email = 'acct.b.20261226155602@example.com'
on conflict (owner_email) do update
set
  eyebrow = excluded.eyebrow,
  title = excluded.title,
  intro = excluded.intro,
  cta_title = excluded.cta_title,
  cta_body = excluded.cta_body,
  created_by = excluded.created_by;

insert into public.pain_points (
  mark,
  title,
  body,
  sort_order,
  is_published,
  owner_email,
  created_by
)
select
  seed.mark,
  seed.title,
  seed.body,
  seed.sort_order,
  true,
  'acct.b.20261226155602@example.com',
  users.id
from (
  values
    (1, '01', '收工之後，仲要對住一疊單據？', '銀包入面仲有幾張單，手機相簿又有轉帳截圖。話晒聽日先入，第二朝已經唔記得邊張做咗。'),
    (2, '02', '想知今個月賺定蝕，都要周圍搵？', '月中有人問你今個月點，你只可以講「等我睇下先」。銀行一個數，excel又一個數，自己都唔知信邊個。'),
    (3, '03', '報價、發票同追數，各做各？', '客人問張單出咗未、幾時到期、錢收咗未，你要周圍搵。搵到嘅時候，有時已經遲咗。')
) as seed(sort_order, mark, title, body)
left join auth.users as users
  on users.email = 'acct.b.20261226155602@example.com'
on conflict (sort_order) do update
set
  mark = excluded.mark,
  title = excluded.title,
  body = excluded.body,
  is_published = excluded.is_published,
  owner_email = excluded.owner_email,
  created_by = excluded.created_by;

notify pgrst, 'reload schema';
