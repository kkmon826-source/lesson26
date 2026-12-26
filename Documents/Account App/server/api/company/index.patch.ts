export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { owner: true });
  const body = await readBody<Record<string, unknown>>(event);
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("companies")
    .update({
      name: typeof body.name === "string" ? body.name.trim() : ctx.company.name,
      br_number: body.brNumber ?? ctx.company.br_number,
      incorporation_date: body.incorporationDate ?? ctx.company.incorporation_date,
      year_end_month: body.yearEndMonth ?? ctx.company.year_end_month,
      year_end_day: body.yearEndDay ?? ctx.company.year_end_day,
      br_expiry_date: body.brExpiryDate ?? ctx.company.br_expiry_date,
      has_employees: body.hasEmployees ?? ctx.company.has_employees,
      has_tax_representative: body.hasTaxRepresentative ?? ctx.company.has_tax_representative,
      e_filing: body.eFiling ?? ctx.company.e_filing,
    })
    .eq("id", ctx.company.id)
    .select("*")
    .single();

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: "無法更新公司資料" });
  }

  await regenerateReminders(data);
  return { company: data };
});
