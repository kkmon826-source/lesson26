export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    bankAccountId?: string;
    year?: number;
    month?: number;
    statementBalance?: number;
  }>(event);
  const year = Number(body.year);
  const month = Number(body.month);
  const range = monthRange(year, month);
  const admin = createAdminSupabaseClient();

  await admin
    .from("bank_statement_lines")
    .update({ status: "outstanding" })
    .eq("company_id", ctx.company.id)
    .eq("bank_account_id", body.bankAccountId)
    .eq("status", "unmatched")
    .gte("line_date", range.start)
    .lte("line_date", range.end);

  const { data: bank } = await admin
    .from("bank_accounts")
    .select("*")
    .eq("id", body.bankAccountId)
    .eq("company_id", ctx.company.id)
    .maybeSingle();
  if (!bank) {
    throw createError({ statusCode: 404, statusMessage: "找不到銀行戶口" });
  }

  const balances = await accountBalances(ctx.company.id, range.end);
  const bankTotal = balances.get(bank.account_id) ?? { debit: 0, credit: 0 };
  const bookBalance = signedBalance("asset", bankTotal.debit, bankTotal.credit);

  await admin.from("reconciliations").upsert(
    {
      company_id: ctx.company.id,
      bank_account_id: bank.id,
      period_year: year,
      period_month: month,
      statement_balance: money(body.statementBalance),
      book_balance: bookBalance,
      status: "completed",
      completed_at: new Date().toISOString(),
    },
    { onConflict: "bank_account_id,period_year,period_month" },
  );

  await admin.from("period_locks").upsert(
    {
      company_id: ctx.company.id,
      year,
      month,
      locked_at: new Date().toISOString(),
      locked_by: ctx.user.id,
      unlocked_at: null,
      unlock_reason: null,
    },
    { onConflict: "company_id,year,month" },
  );

  return { ok: true };
});
