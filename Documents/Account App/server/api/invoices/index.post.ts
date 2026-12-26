export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    contactId?: string;
    issueDate?: string;
    dueDate?: string;
    notes?: string;
    lines?: Array<{ description?: string; quantity?: number; unitPrice?: number; accountId?: string }>;
  }>(event);

  if (!body.contactId || !body.issueDate || !body.dueDate || !body.lines?.length) {
    throw createError({ statusCode: 400, statusMessage: "請填寫客戶、日期同發票項目" });
  }

  const sales = await accountByCode(ctx.company.id, "4000");
  const lines = body.lines.map((line) => {
    const quantity = money(line.quantity || 1);
    const unitPrice = money(line.unitPrice);
    return {
      description: line.description?.trim() || "服務",
      quantity,
      unit_price: unitPrice,
      account_id: line.accountId || sales.id,
      amount: money(quantity * unitPrice),
    };
  });
  const total = money(lines.reduce((sum, line) => sum + line.amount, 0));
  const admin = createAdminSupabaseClient();
  const number = await nextDocNumber(ctx.company.id, "invoices", "INV");

  const { data: invoice, error } = await admin
    .from("invoices")
    .insert({
      company_id: ctx.company.id,
      contact_id: body.contactId,
      number,
      issue_date: body.issueDate,
      due_date: body.dueDate,
      notes: body.notes?.trim() || null,
      total,
      created_by: ctx.user.id,
    })
    .select("*")
    .single();

  if (error || !invoice) {
    throw createError({ statusCode: 500, statusMessage: "無法建立發票" });
  }

  await admin.from("invoice_lines").insert(
    lines.map((line) => ({ ...line, invoice_id: invoice.id, company_id: ctx.company.id })),
  );

  return { invoice };
});
