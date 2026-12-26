-- Hong Kong SME accounting schema.
-- Tables live in the shared Supabase project and do not touch FeelGoodSpace tables.

create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  br_number text,
  incorporation_date date,
  year_end_month integer not null default 3 check (year_end_month between 1 and 12),
  year_end_day integer not null default 31 check (year_end_day between 1 and 31),
  br_expiry_date date,
  has_employees boolean not null default false,
  has_tax_representative boolean not null default false,
  e_filing boolean not null default true,
  currency text not null default 'HKD',
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'bookkeeper', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create table if not exists public.company_invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  email text not null,
  role text not null check (role in ('bookkeeper', 'viewer')),
  invited_by uuid not null references auth.users (id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  code text not null,
  name text not null,
  type text not null check (type in ('asset', 'liability', 'equity', 'income', 'expense')),
  subtype text,
  is_system boolean not null default true,
  is_active boolean not null default true,
  unique (company_id, code)
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('customer', 'supplier', 'both')),
  name text not null,
  email text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  entry_date date not null,
  memo text,
  source_type text not null,
  source_id uuid,
  status text not null default 'posted' check (status in ('posted', 'void')),
  voided_at timestamptz,
  void_reason text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.journal_entries (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  account_id uuid not null references public.accounts (id),
  debit numeric(14,2) not null default 0 check (debit >= 0),
  credit numeric(14,2) not null default 0 check (credit >= 0),
  description text,
  check (not (debit > 0 and credit > 0)),
  check (debit > 0 or credit > 0)
);

create table if not exists public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  txn_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  category_account_id uuid not null references public.accounts (id),
  payment_account_id uuid not null references public.accounts (id),
  contact_id uuid references public.contacts (id),
  memo text,
  journal_entry_id uuid references public.journal_entries (id),
  status text not null default 'posted' check (status in ('posted', 'void')),
  void_reason text,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  transaction_id uuid references public.ledger_transactions (id) on delete cascade,
  invoice_id uuid,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contact_id uuid not null references public.contacts (id),
  number text not null,
  issue_date date not null,
  due_date date not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'partial', 'paid', 'void')),
  notes text,
  total numeric(14,2) not null default 0,
  amount_paid numeric(14,2) not null default 0,
  journal_entry_id uuid references public.journal_entries (id),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (company_id, number)
);

create table if not exists public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(14,2) not null,
  account_id uuid not null references public.accounts (id),
  amount numeric(14,2) not null
);

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  paid_on date not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_account_id uuid not null references public.accounts (id),
  journal_entry_id uuid references public.journal_entries (id),
  created_at timestamptz not null default now()
);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contact_id uuid not null references public.contacts (id),
  number text not null,
  issue_date date not null,
  due_date date not null,
  status text not null default 'draft' check (status in ('draft', 'open', 'partial', 'paid', 'void')),
  notes text,
  total numeric(14,2) not null default 0,
  amount_paid numeric(14,2) not null default 0,
  journal_entry_id uuid references public.journal_entries (id),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (company_id, number)
);

create table if not exists public.bill_lines (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(14,2) not null,
  account_id uuid not null references public.accounts (id),
  amount numeric(14,2) not null
);

create table if not exists public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  paid_on date not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_account_id uuid not null references public.accounts (id),
  journal_entry_id uuid references public.journal_entries (id),
  created_at timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  account_id uuid not null references public.accounts (id),
  name text not null,
  bank_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.bank_statement_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  bank_account_id uuid not null references public.bank_accounts (id) on delete cascade,
  line_date date not null,
  description text,
  amount numeric(14,2) not null,
  matched_journal_line_id uuid references public.journal_lines (id),
  status text not null default 'unmatched' check (status in ('unmatched', 'matched', 'outstanding', 'booked')),
  created_at timestamptz not null default now()
);

create table if not exists public.reconciliations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  bank_account_id uuid not null references public.bank_accounts (id) on delete cascade,
  period_year integer not null,
  period_month integer not null check (period_month between 1 and 12),
  statement_balance numeric(14,2) not null default 0,
  book_balance numeric(14,2) not null default 0,
  status text not null default 'open' check (status in ('open', 'completed')),
  completed_at timestamptz,
  unique (bank_account_id, period_year, period_month)
);

create table if not exists public.period_locks (
  company_id uuid not null references public.companies (id) on delete cascade,
  year integer not null,
  month integer not null check (month between 1 and 12),
  locked_at timestamptz not null default now(),
  locked_by uuid references auth.users (id),
  unlock_reason text,
  unlocked_at timestamptz,
  unlocked_by uuid references auth.users (id),
  primary key (company_id, year, month)
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  kind text not null,
  title text not null,
  due_date date not null,
  status text not null default 'open' check (status in ('open', 'done')),
  notes text,
  override_due_date date,
  created_at timestamptz not null default now(),
  unique (company_id, kind, due_date)
);

create index if not exists journal_entries_company_date_idx on public.journal_entries (company_id, entry_date);
create index if not exists journal_lines_company_account_idx on public.journal_lines (company_id, account_id);
create index if not exists ledger_transactions_company_date_idx on public.ledger_transactions (company_id, txn_date);
create index if not exists reminders_company_due_idx on public.reminders (company_id, due_date);

create or replace function public.acct_is_member(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_members
    where company_id = cid
      and user_id = auth.uid()
  );
$$;

create or replace function public.acct_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at
  before update on public.companies
  for each row
  execute procedure public.acct_set_updated_at();

drop trigger if exists ledger_transactions_set_updated_at on public.ledger_transactions;
create trigger ledger_transactions_set_updated_at
  before update on public.ledger_transactions
  for each row
  execute procedure public.acct_set_updated_at();

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.company_invites enable row level security;
alter table public.accounts enable row level security;
alter table public.contacts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;
alter table public.ledger_transactions enable row level security;
alter table public.attachments enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
alter table public.invoice_payments enable row level security;
alter table public.bills enable row level security;
alter table public.bill_lines enable row level security;
alter table public.bill_payments enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.bank_statement_lines enable row level security;
alter table public.reconciliations enable row level security;
alter table public.period_locks enable row level security;
alter table public.reminders enable row level security;

revoke all on table public.companies from anon, authenticated;
revoke all on table public.company_members from anon, authenticated;
revoke all on table public.company_invites from anon, authenticated;
revoke all on table public.accounts from anon, authenticated;
revoke all on table public.contacts from anon, authenticated;
revoke all on table public.journal_entries from anon, authenticated;
revoke all on table public.journal_lines from anon, authenticated;
revoke all on table public.ledger_transactions from anon, authenticated;
revoke all on table public.attachments from anon, authenticated;
revoke all on table public.invoices from anon, authenticated;
revoke all on table public.invoice_lines from anon, authenticated;
revoke all on table public.invoice_payments from anon, authenticated;
revoke all on table public.bills from anon, authenticated;
revoke all on table public.bill_lines from anon, authenticated;
revoke all on table public.bill_payments from anon, authenticated;
revoke all on table public.bank_accounts from anon, authenticated;
revoke all on table public.bank_statement_lines from anon, authenticated;
revoke all on table public.reconciliations from anon, authenticated;
revoke all on table public.period_locks from anon, authenticated;
revoke all on table public.reminders from anon, authenticated;

grant select on table public.companies to authenticated;
grant select on table public.company_members to authenticated;
grant select on table public.company_invites to authenticated;
grant select on table public.accounts to authenticated;
grant select on table public.contacts to authenticated;
grant select on table public.journal_entries to authenticated;
grant select on table public.journal_lines to authenticated;
grant select on table public.ledger_transactions to authenticated;
grant select on table public.attachments to authenticated;
grant select on table public.invoices to authenticated;
grant select on table public.invoice_lines to authenticated;
grant select on table public.invoice_payments to authenticated;
grant select on table public.bills to authenticated;
grant select on table public.bill_lines to authenticated;
grant select on table public.bill_payments to authenticated;
grant select on table public.bank_accounts to authenticated;
grant select on table public.bank_statement_lines to authenticated;
grant select on table public.reconciliations to authenticated;
grant select on table public.period_locks to authenticated;
grant select on table public.reminders to authenticated;

drop policy if exists "Members read companies" on public.companies;
create policy "Members read companies" on public.companies
  for select to authenticated using (public.acct_is_member(id));

drop policy if exists "Members read memberships" on public.company_members;
create policy "Members read memberships" on public.company_members
  for select to authenticated using (public.acct_is_member(company_id) or user_id = auth.uid());

drop policy if exists "Members read invites" on public.company_invites;
create policy "Members read invites" on public.company_invites
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read accounts" on public.accounts;
create policy "Members read accounts" on public.accounts
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read contacts" on public.contacts;
create policy "Members read contacts" on public.contacts
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read journal entries" on public.journal_entries;
create policy "Members read journal entries" on public.journal_entries
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read journal lines" on public.journal_lines;
create policy "Members read journal lines" on public.journal_lines
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read transactions" on public.ledger_transactions;
create policy "Members read transactions" on public.ledger_transactions
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read attachments" on public.attachments;
create policy "Members read attachments" on public.attachments
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read invoices" on public.invoices;
create policy "Members read invoices" on public.invoices
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read invoice lines" on public.invoice_lines;
create policy "Members read invoice lines" on public.invoice_lines
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read invoice payments" on public.invoice_payments;
create policy "Members read invoice payments" on public.invoice_payments
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read bills" on public.bills;
create policy "Members read bills" on public.bills
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read bill lines" on public.bill_lines;
create policy "Members read bill lines" on public.bill_lines
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read bill payments" on public.bill_payments;
create policy "Members read bill payments" on public.bill_payments
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read bank accounts" on public.bank_accounts;
create policy "Members read bank accounts" on public.bank_accounts
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read statement lines" on public.bank_statement_lines;
create policy "Members read statement lines" on public.bank_statement_lines
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read reconciliations" on public.reconciliations;
create policy "Members read reconciliations" on public.reconciliations
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read period locks" on public.period_locks;
create policy "Members read period locks" on public.period_locks
  for select to authenticated using (public.acct_is_member(company_id));

drop policy if exists "Members read reminders" on public.reminders;
create policy "Members read reminders" on public.reminders
  for select to authenticated using (public.acct_is_member(company_id));

insert into storage.buckets (id, name, public)
values ('acct-files', 'acct-files', false)
on conflict (id) do nothing;
