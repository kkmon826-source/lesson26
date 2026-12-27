-- Public site pages and contact details for 小店賬房.
-- Seeded under the demo account acct.b.20261226155602@example.com.

create table if not exists public.site_contact (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  reply_method text not null,
  reply_note text not null,
  intro text not null,
  owner_email text not null unique,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  eyebrow text not null,
  title text not null,
  updated_label text not null,
  sections jsonb not null,
  owner_email text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.site_contact enable row level security;
alter table public.site_pages enable row level security;

revoke all on table public.site_contact from anon, authenticated;
revoke all on table public.site_pages from anon, authenticated;

insert into public.site_contact (
  email,
  reply_method,
  reply_note,
  intro,
  owner_email,
  created_by
)
select
  'goodsforu102@gmail.com',
  '電郵回覆',
  '一般查詢會喺兩個工作天內跟進',
  '有使用問題、帳戶查詢或意見，可以留低資料。我哋會喺辦公時間內回覆。',
  'acct.b.20261226155602@example.com',
  users.id
from auth.users as users
where users.email = 'acct.b.20261226155602@example.com'
on conflict (owner_email) do update
set
  email = excluded.email,
  reply_method = excluded.reply_method,
  reply_note = excluded.reply_note,
  intro = excluded.intro,
  created_by = excluded.created_by;

insert into public.site_pages (
  slug,
  eyebrow,
  title,
  updated_label,
  sections,
  owner_email,
  created_by
)
select
  seed.slug,
  seed.eyebrow,
  seed.title,
  seed.updated_label,
  seed.sections::jsonb,
  'acct.b.20261226155602@example.com',
  users.id
from (
  values
    (
      'terms',
      '法律資料',
      '服務條款',
      '最後更新：2026年12月27日',
      '[
        {"heading":"1. 服務範圍","body":"ShopBooks 提供香港小店日常記帳、報價、發票、提醒同報表畫面，方便你睇收入、支出同利潤。呢套系統用嚟整理管理賬，唔會代你向稅務局、公司註冊處或積金局提交文件。"},
        {"heading":"2. 帳戶責任","body":"你需要妥善保管登入資料，並確保輸入嘅公司、客戶同單據資料正確。帳戶只限你本人或獲授權同事使用。"},
        {"heading":"3. 資料與內容","body":"你上載嘅收據、發票同公司資料仍然屬於你。你授權系統處理呢啲資料，只為提供記帳、查詢、提醒同文件功能。"},
        {"heading":"4. 唔構成專業意見","body":"系統顯示嘅數字、提醒同說明只供日常管理參考，唔構成會計、審計、稅務或法律意見。需要法定申報或審計時，請交由合資格專業人士處理。"},
        {"heading":"5. 服務變更","body":"我哋可能更新功能、版面或呢份條款。更新後繼續使用服務，即表示你接受最新版本。"}
      ]'
    ),
    (
      'privacy',
      '法律資料',
      '隱私政策',
      '最後更新：2026年12月27日',
      '[
        {"heading":"1. 收集咩資料","body":"註冊時會收集電郵同登入資料。使用服務時，亦可能保存公司資料、客戶資料、收據相片、交易紀錄、報價單同發票內容。"},
        {"heading":"2. 點樣使用","body":"資料只用嚟提供登入、記帳、查數、提醒、報表同文件功能，以及維持帳戶安全。我哋唔會出售你嘅個人或公司資料。"},
        {"heading":"3. 保存同保護","body":"帳戶資料會按公司成員權限分開存放。你應該只邀請需要睇帳嘅同事，並避免將密碼交俾其他人。"},
        {"heading":"4. 第三方服務","body":"登入、資料庫同部分智能辨識功能可能使用第三方服務處理所需資料。呢啲服務只會收到完成功能所需嘅內容。"},
        {"heading":"5. 你的選擇","body":"你可以喺帳戶內查閱同更新公司資料。如要查詢、更正或刪除個人資料，可以經聯絡頁面同我哋聯絡。"}
      ]'
    )
) as seed(slug, eyebrow, title, updated_label, sections)
left join auth.users as users
  on users.email = 'acct.b.20261226155602@example.com'
on conflict (slug) do update
set
  eyebrow = excluded.eyebrow,
  title = excluded.title,
  updated_label = excluded.updated_label,
  sections = excluded.sections,
  owner_email = excluded.owner_email,
  created_by = excluded.created_by;

notify pgrst, 'reload schema';
