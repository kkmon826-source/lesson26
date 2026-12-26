export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const body = await readBody<{ date?: string; amount?: number; paymentAccountId?: string }>(event);
  const amount = money(body.amount);
  const admin = createAdminSupabaseClient();
  const { data: bill } = await admin
    .from("bills")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!bill || !["open", "partial"].includes(bill.status)) {
    throw createError({ statusCode: 409, statusMessage: "呢張賬單而家唔可以付款" });
  }
  const outstanding = money(bill.total - bill.amount_paid);
  if (!body.date || !body.paymentAccountId || amount <= 0 || amount - outstanding > 0.001) {
    throw createError({ statusCode: 400, statusMessage: "付款金額或戶口不正確" });
  }
  const ap = await accountByCode(ctx.company.id, "2000");
  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: body.date,
    memo: `支付賬單 ${bill.number}`,
    sourceType: "bill_payment",
    sourceId: bill.id,
    createdBy: ctx.user.id,
    lines: [
      { accountId: ap.id, debit: amount },
      { accountId: body.paymentAccountId, credit: amount },
    ],
  });
  await admin.from("bill_payments").insert({
    bill_id: bill.id,
    company_id: ctx.company.id,
    paid_on: body.date,
    amount,
    payment_account_id: body.paymentAccountId,
    journal_entry_id: entryId,
  });
  const paid = money(bill.amount_paid + amount);
  await admin
    .from("bills")
    .update({ amount_paid: paid, status: paid + 0.001 >= money(bill.total) ? "paid" : "partial" })
    .eq("id", bill.id);
  return { ok: true };
});
