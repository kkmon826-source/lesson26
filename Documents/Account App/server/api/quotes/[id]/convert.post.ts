export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: quote } = await admin
    .from("quotations")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();

  if (!quote || quote.status === "void") {
    throw createError({ statusCode: 404, statusMessage: "找不到報價單" });
  }
  if (quote.invoice_id) {
    return { invoiceId: quote.invoice_id };
  }

  const { data: lines } = await admin.from("quotation_lines").select("*").eq("quotation_id", id);
  const sales = await accountByCode(ctx.company.id, "4000");
  const number = await nextDocNumber(ctx.company.id, "invoices", "INV");
  const today = isoDate(new Date());

  const { data: invoice, error } = await admin
    .from("invoices")
    .insert({
      company_id: ctx.company.id,
      contact_id: quote.contact_id,
      number,
      issue_date: today,
      due_date: today,
      notes: quote.notes,
      total: quote.total,
      created_by: ctx.user.id,
    })
    .select("*")
    .single();

  if (error || !invoice) {
    throw createError({ statusCode: 500, statusMessage: "無法由報價單開出發票" });
  }

  await admin.from("invoice_lines").insert(
    (lines ?? []).map((line) => ({
      invoice_id: invoice.id,
      company_id: ctx.company.id,
      description: line.description,
      quantity: line.quantity,
      unit_price: line.unit_price,
      account_id: sales.id,
      amount: line.amount,
    })),
  );

  await admin
    .from("quotations")
    .update({ status: "accepted", invoice_id: invoice.id })
    .eq("id", quote.id);

  return { invoiceId: invoice.id };
});
