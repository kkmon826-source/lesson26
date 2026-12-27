export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: quote } = await admin
    .from("quotations")
    .select("*, contact:contact_id(*)")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();

  if (!quote) {
    throw createError({ statusCode: 404, statusMessage: "找不到報價單" });
  }

  const { data: lines } = await admin.from("quotation_lines").select("*").eq("quotation_id", id);
  return { quote, lines: lines ?? [], company: ctx.company };
});
