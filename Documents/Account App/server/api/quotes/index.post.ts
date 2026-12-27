export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    contactId?: string;
    issueDate?: string;
    validUntil?: string;
    notes?: string;
    lines?: Array<{ description?: string; quantity?: number; unitPrice?: number }>;
  }>(event);

  if (!body.contactId || !body.issueDate || !body.lines?.length) {
    throw createError({ statusCode: 400, statusMessage: "請填寫客戶、日期同項目" });
  }

  const lines = body.lines.map((line) => {
    const quantity = money(line.quantity || 1);
    const unitPrice = money(line.unitPrice);
    return {
      description: line.description?.trim() || "服務",
      quantity,
      unit_price: unitPrice,
      amount: money(quantity * unitPrice),
    };
  });
  const total = money(lines.reduce((sum, line) => sum + line.amount, 0));
  const admin = createAdminSupabaseClient();
  const number = await nextDocNumber(ctx.company.id, "quotations", "QT");

  const { data: quote, error } = await admin
    .from("quotations")
    .insert({
      company_id: ctx.company.id,
      contact_id: body.contactId,
      number,
      issue_date: body.issueDate,
      valid_until: body.validUntil || null,
      notes: body.notes?.trim() || null,
      total,
      created_by: ctx.user.id,
    })
    .select("*")
    .single();

  if (error || !quote) {
    throw createError({ statusCode: 500, statusMessage: "無法建立報價單，請先更新資料庫" });
  }

  await admin.from("quotation_lines").insert(
    lines.map((line) => ({ ...line, quotation_id: quote.id, company_id: ctx.company.id })),
  );

  return { quote };
});
