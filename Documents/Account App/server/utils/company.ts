import type { H3Event } from "h3";

export type CompanyRole = "owner" | "bookkeeper" | "viewer";

export type CompanyRecord = {
  id: string;
  name: string;
  br_number: string | null;
  incorporation_date: string | null;
  year_end_month: number;
  year_end_day: number;
  br_expiry_date: string | null;
  has_employees: boolean;
  has_tax_representative: boolean;
  e_filing: boolean;
  currency: string;
};

export type CompanyContext = {
  user: { id: string; email: string | null };
  company: CompanyRecord;
  role: CompanyRole;
};

const COMPANY_COOKIE = "acct_company";

export function setCompanyCookie(event: H3Event, companyId: string) {
  setCookie(event, COMPANY_COOKIE, companyId, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function listMemberships(userId: string) {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("company_members")
    .select("role, companies(*)")
    .eq("user_id", userId);

  if (error) {
    throw createError({ statusCode: 500, statusMessage: "無法讀取公司列表" });
  }

  return (data ?? [])
    .map((row) => {
      const company = Array.isArray(row.companies) ? row.companies[0] : row.companies;
      if (!company) return null;
      return { role: row.role as CompanyRole, company: company as CompanyRecord };
    })
    .filter(Boolean) as Array<{ role: CompanyRole; company: CompanyRecord }>;
}

export async function requireCompany(
  event: H3Event,
  options?: { write?: boolean; owner?: boolean; skipBilling?: boolean },
): Promise<CompanyContext> {
  const user = await requireUser(event);
  await acceptPendingInvites(user);

  const requested =
    getHeader(event, "x-company-id") ||
    getCookie(event, COMPANY_COOKIE) ||
    (getQuery(event).companyId as string | undefined);

  const memberships = await listMemberships(user.id);
  if (!memberships.length) {
    throw createError({ statusCode: 409, statusMessage: "請先建立公司" });
  }

  const selected =
    memberships.find((item) => item.company.id === requested) ?? memberships[0];

  if (options?.owner && selected.role !== "owner") {
    throw createError({ statusCode: 403, statusMessage: "只有擁有人可以做呢個操作" });
  }

  if (options?.write && selected.role === "viewer") {
    throw createError({ statusCode: 403, statusMessage: "只讀帳號唔可以改賬" });
  }

  setCompanyCookie(event, selected.company.id);
  if (!options?.skipBilling) {
    await assertCompanyAccess(selected.company.id);
  }
  return { user, company: selected.company, role: selected.role };
}

export async function seedCompanyBooks(companyId: string) {
  const admin = createAdminSupabaseClient();
  const { data: accounts, error } = await admin
    .from("accounts")
    .insert(
      HK_CHART_OF_ACCOUNTS.map((item) => ({
        company_id: companyId,
        code: item.code,
        name: item.name,
        type: item.type,
        subtype: item.subtype,
        is_system: true,
      })),
    )
    .select("id, code");

  if (error || !accounts) {
    throw createError({ statusCode: 500, statusMessage: "無法建立會計科目" });
  }

  const bank = accounts.find((item) => item.code === "1000");
  const cash = accounts.find((item) => item.code === "1010");
  if (!bank || !cash) {
    throw createError({ statusCode: 500, statusMessage: "缺少銀行或現金科目" });
  }

  await admin.from("bank_accounts").insert([
    { company_id: companyId, account_id: bank.id, name: "公司銀行戶口", bank_name: "銀行" },
    { company_id: companyId, account_id: cash.id, name: "現金", bank_name: "現金" },
  ]);
}

export async function accountByCode(companyId: string, code: string) {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("accounts")
    .select("id, code, name, type, subtype")
    .eq("company_id", companyId)
    .eq("code", code)
    .maybeSingle();

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: `找不到科目 ${code}` });
  }

  return data;
}

export async function assertPeriodOpen(companyId: string, date: string) {
  const [year, month] = date.split("-").map(Number);
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("period_locks")
    .select("unlocked_at")
    .eq("company_id", companyId)
    .eq("year", year)
    .eq("month", month)
    .maybeSingle();

  if (data && !data.unlocked_at) {
    throw createError({
      statusCode: 409,
      statusMessage: "呢個月已經月結鎖定，要先由擁有人解鎖",
    });
  }
}
