-- Quotations for the simple quote → invoice flow.

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contact_id uuid not null references public.contacts (id),
  number text not null,
  issue_date date not null,
  valid_until date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'void')),
  notes text,
  total numeric(14,2) not null default 0,
  invoice_id uuid references public.invoices (id),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (company_id, number)
);

create table if not exists public.quotation_lines (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(14,2) not null,
  amount numeric(14,2) not null
);

alter table public.quotations enable row level security;
alter table public.quotation_lines enable row level security;

revoke all on table public.quotations from anon, authenticated;
revoke all on table public.quotation_lines from anon, authenticated;

grant select on table public.quotations to authenticated;
grant select on table public.quotation_lines to authenticated;

drop policy if exists "Members read quotations" on public.quotations;
create policy "Members read quotations" on public.quotations
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read quotation lines" on public.quotation_lines;
create policy "Members read quotation lines" on public.quotation_lines
  for select to authenticated using (public.acct_is_member(company_id));
