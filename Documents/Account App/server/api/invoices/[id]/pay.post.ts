export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const body = await readBody<{ date?: string; amount?: number; paymentAccountId?: string }>(event);
  const amount = money(body.amount);
  const admin = createAdminSupabaseClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();

  if (!invoice || !["sent", "partial"].includes(invoice.status)) {
    throw createError({ statusCode: 409, statusMessage: "呢張發票而家唔可以收款" });
  }

  const outstanding = money(invoice.total - invoice.amount_paid);
  if (!body.date || !body.paymentAccountId || amount <= 0 || amount - outstanding > 0.001) {
    throw createError({ statusCode: 400, statusMessage: "收款金額或戶口不正確" });
  }

  const ar = await accountByCode(ctx.company.id, "1100");
  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: body.date,
    memo: `發票收款 ${invoice.number}`,
    sourceType: "invoice_payment",
    sourceId: invoice.id,
    createdBy: ctx.user.id,
    lines: [
      { accountId: body.paymentAccountId, debit: amount },
      { accountId: ar.id, credit: amount },
    ],
  });

  await admin.from("invoice_payments").insert({
    invoice_id: invoice.id,
    company_id: ctx.company.id,
    paid_on: body.date,
    amount,
    payment_account_id: body.paymentAccountId,
    journal_entry_id: entryId,
  });

  const paid = money(invoice.amount_paid + amount);
  await admin
    .from("invoices")
    .update({
      amount_paid: paid,
      status: invoiceStatus(money(invoice.total), paid, "sent"),
    })
    .eq("id", invoice.id);

  return { ok: true, amountPaid: paid };
});
