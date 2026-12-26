export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    bankAccountId?: string;
    date?: string;
    description?: string;
    amount?: number;
    statementBalance?: number;
    year?: number;
    month?: number;
  }>(event);

  if (!body.bankAccountId || !body.date || body.amount === undefined) {
    throw createError({ statusCode: 400, statusMessage: "請填寫月結單日期同金額" });
  }

  const admin = createAdminSupabaseClient();
  const { data: bank } = await admin
    .from("bank_accounts")
    .select("id")
    .eq("company_id", ctx.company.id)
    .eq("id", body.bankAccountId)
    .maybeSingle();
  if (!bank) {
    throw createError({ statusCode: 404, statusMessage: "找不到銀行戶口" });
  }

  await admin.from("bank_statement_lines").insert({
    company_id: ctx.company.id,
    bank_account_id: bank.id,
    line_date: body.date,
    description: body.description?.trim() || null,
    amount: money(body.amount),
  });

  if (body.year && body.month && body.statementBalance !== undefined) {
    await admin.from("reconciliations").upsert(
      {
        company_id: ctx.company.id,
        bank_account_id: bank.id,
        period_year: body.year,
        period_month: body.month,
        statement_balance: money(body.statementBalance),
      },
      { onConflict: "bank_account_id,period_year,period_month" },
    );
  }

  return { ok: true };
});
