export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!invoice || invoice.status === "void") {
    throw createError({ statusCode: 404, statusMessage: "找不到發票" });
  }
  if (money(invoice.amount_paid) > 0) {
    throw createError({ statusCode: 409, statusMessage: "已有收款嘅發票唔可以作廢" });
  }
  if (invoice.journal_entry_id) {
    await voidJournal({
      companyId: ctx.company.id,
      entryId: invoice.journal_entry_id,
      reason: `作廢發票 ${invoice.number}`,
      createdBy: ctx.user.id,
    });
  }
  await admin.from("invoices").update({ status: "void" }).eq("id", invoice.id);
  return { ok: true };
});
