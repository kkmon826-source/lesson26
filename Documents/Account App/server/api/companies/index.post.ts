export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const body = await readBody<{
    name?: string;
    brNumber?: string;
    incorporationDate?: string;
    yearEndMonth?: number;
    yearEndDay?: number;
    brExpiryDate?: string;
    hasEmployees?: boolean;
    hasTaxRepresentative?: boolean;
    eFiling?: boolean;
  }>(event);

  const name = body?.name?.trim() ?? "";
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: "請輸入公司名稱" });
  }

  const admin = createAdminSupabaseClient();
  const { data: company, error } = await admin
    .from("companies")
    .insert({
      name,
      br_number: body.brNumber?.trim() || null,
      incorporation_date: body.incorporationDate || null,
      year_end_month: body.yearEndMonth || 3,
      year_end_day: body.yearEndDay || 31,
      br_expiry_date: body.brExpiryDate || null,
      has_employees: Boolean(body.hasEmployees),
      has_tax_representative: Boolean(body.hasTaxRepresentative),
      e_filing: body.eFiling !== false,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error || !company) {
    throw createError({ statusCode: 500, statusMessage: "無法建立公司" });
  }

  const { error: memberError } = await admin.from("company_members").insert({
    company_id: company.id,
    user_id: user.id,
    role: "owner",
  });

  if (memberError) {
    throw createError({ statusCode: 500, statusMessage: "無法加入公司成員" });
  }

  await seedCompanyBooks(company.id);
  await regenerateReminders(company);
  await ensureCompanyTrial(company.id);
  setCompanyCookie(event, company.id);
  return { company, role: "owner" };
});
