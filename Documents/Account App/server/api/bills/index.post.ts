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
    throw createError({ statusCode: 400, statusMessage: "請填寫供應商、日期同賬單項目" });
  }

  const expense = await accountByCode(ctx.company.id, "7900");
  const lines = body.lines.map((line) => {
    const quantity = money(line.quantity || 1);
    const unitPrice = money(line.unitPrice);
    return {
      description: line.description?.trim() || "費用",
      quantity,
      unit_price: unitPrice,
      account_id: line.accountId || expense.id,
      amount: money(quantity * unitPrice),
    };
  });
  const total = money(lines.reduce((sum, line) => sum + line.amount, 0));
  const admin = createAdminSupabaseClient();
  const number = await nextDocNumber(ctx.company.id, "bills", "BILL");
  const { data: bill, error } = await admin
    .from("bills")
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
  if (error || !bill) {
    throw createError({ statusCode: 500, statusMessage: "無法建立供應商賬單" });
  }
  await admin.from("bill_lines").insert(
    lines.map((line) => ({ ...line, bill_id: bill.id, company_id: ctx.company.id })),
  );
  return { bill };
});
