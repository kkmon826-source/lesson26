export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{ statementLineId?: string; kind?: "fee" | "income" | "expense" }>(event);
  const admin = createAdminSupabaseClient();
  const { data: line } = await admin
    .from("bank_statement_lines")
    .select("*, bank:bank_account_id(*)")
    .eq("company_id", ctx.company.id)
    .eq("id", body.statementLineId)
    .maybeSingle();
  if (!line || line.status === "matched") {
    throw createError({ statusCode: 404, statusMessage: "找不到未配對月結單項目" });
  }

  const bank = Array.isArray(line.bank) ? line.bank[0] : line.bank;
  const amount = Math.abs(money(line.amount));
  const fee = await accountByCode(ctx.company.id, body.kind === "fee" ? "6800" : money(line.amount) > 0 ? "4900" : "7900");
  const paymentAccountId = bank.account_id;
  const kind = money(line.amount) > 0 ? "income" : "expense";

  const { data: txn } = await admin
    .from("ledger_transactions")
    .insert({
      company_id: ctx.company.id,
      kind,
      txn_date: line.line_date,
      amount,
      category_account_id: fee.id,
      payment_account_id: paymentAccountId,
      memo: line.description || (body.kind === "fee" ? "銀行手續費" : "月結單補記"),
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: line.line_date,
    memo: line.description || "月結單補記",
    sourceType: "transaction",
    sourceId: txn?.id,
    createdBy: ctx.user.id,
    lines:
      kind === "income"
        ? [
            { accountId: paymentAccountId, debit: amount },
            { accountId: fee.id, credit: amount },
          ]
        : [
            { accountId: fee.id, debit: amount },
            { accountId: paymentAccountId, credit: amount },
          ],
  });

  if (txn) {
    await admin.from("ledger_transactions").update({ journal_entry_id: entryId }).eq("id", txn.id);
  }

  const { data: journalLine } = await admin
    .from("journal_lines")
    .select("id")
    .eq("entry_id", entryId)
    .eq("account_id", paymentAccountId)
    .maybeSingle();

  await admin
    .from("bank_statement_lines")
    .update({ status: "matched", matched_journal_line_id: journalLine?.id ?? null })
    .eq("id", line.id);

  return { ok: true };
});
