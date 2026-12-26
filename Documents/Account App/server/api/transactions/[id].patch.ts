export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const body = await readBody<{
    kind?: "income" | "expense";
    date?: string;
    amount?: number;
    categoryAccountId?: string;
    paymentAccountId?: string;
    contactId?: string;
    memo?: string;
  }>(event);

  const admin = createAdminSupabaseClient();
  const { data: txn } = await admin
    .from("ledger_transactions")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();

  if (!txn || txn.status === "void" || !txn.journal_entry_id) {
    throw createError({ statusCode: 404, statusMessage: "找不到可修改嘅收支" });
  }

  await voidJournal({
    companyId: ctx.company.id,
    entryId: txn.journal_entry_id,
    reason: "修改收支",
    createdBy: ctx.user.id,
  });
  await admin
    .from("ledger_transactions")
    .update({ status: "void", void_reason: "修改收支" })
    .eq("id", txn.id);

  const kind = body.kind || txn.kind;
  const date = body.date || txn.txn_date;
  const amount = money(body.amount ?? txn.amount);
  const categoryAccountId = body.categoryAccountId || txn.category_account_id;
  const paymentAccountId = body.paymentAccountId || txn.payment_account_id;

  const { data: created } = await admin
    .from("ledger_transactions")
    .insert({
      company_id: ctx.company.id,
      kind,
      txn_date: date,
      amount,
      category_account_id: categoryAccountId,
      payment_account_id: paymentAccountId,
      contact_id: body.contactId ?? txn.contact_id,
      memo: body.memo ?? txn.memo,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  const entryId = await postJournal({
    companyId: ctx.company.id,
    date,
    memo: body.memo || txn.memo || (kind === "income" ? "收入" : "支出"),
    sourceType: "transaction",
    sourceId: created?.id,
    createdBy: ctx.user.id,
    lines:
      kind === "income"
        ? [
            { accountId: paymentAccountId, debit: amount },
            { accountId: categoryAccountId, credit: amount },
          ]
        : [
            { accountId: categoryAccountId, debit: amount },
            { accountId: paymentAccountId, credit: amount },
          ],
  });

  if (created) {
    await admin.from("ledger_transactions").update({ journal_entry_id: entryId }).eq("id", created.id);
  }

  return { id: created?.id };
});
