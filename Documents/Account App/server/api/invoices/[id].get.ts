export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("*, contact:contact_id(*)")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!invoice) {
    throw createError({ statusCode: 404, statusMessage: "找不到發票" });
  }
  const { data: lines } = await admin.from("invoice_lines").select("*").eq("invoice_id", id);
  const { data: payments } = await admin.from("invoice_payments").select("*").eq("invoice_id", id);
  return { invoice, lines: lines ?? [], payments: payments ?? [], company: ctx.company };
});
