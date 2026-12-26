export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    kind?: "income" | "expense";
    date?: string;
    amount?: number;
    categoryAccountId?: string;
    paymentAccountId?: string;
    contactId?: string;
    memo?: string;
  }>(event);

  const amount = money(body.amount);
  if (!body.kind || !body.date || amount <= 0 || !body.categoryAccountId || !body.paymentAccountId) {
    throw createError({ statusCode: 400, statusMessage: "請填寫日期、金額、類別同戶口" });
  }

  const admin = createAdminSupabaseClient();
  const { data: txn, error } = await admin
    .from("ledger_transactions")
    .insert({
      company_id: ctx.company.id,
      kind: body.kind,
      txn_date: body.date,
      amount,
      category_account_id: body.categoryAccountId,
      payment_account_id: body.paymentAccountId,
      contact_id: body.contactId || null,
      memo: body.memo?.trim() || null,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (error || !txn) {
    throw createError({ statusCode: 500, statusMessage: "無法儲存收支" });
  }

  const lines =
    body.kind === "income"
      ? [
          { accountId: body.paymentAccountId, debit: amount },
          { accountId: body.categoryAccountId, credit: amount },
        ]
      : [
          { accountId: body.categoryAccountId, debit: amount },
          { accountId: body.paymentAccountId, credit: amount },
        ];

  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: body.date,
    memo: body.memo || (body.kind === "income" ? "收入" : "支出"),
    sourceType: "transaction",
    sourceId: txn.id,
    createdBy: ctx.user.id,
    lines,
  });

  await admin.from("ledger_transactions").update({ journal_entry_id: entryId }).eq("id", txn.id);
  return { id: txn.id, journalEntryId: entryId };
});
