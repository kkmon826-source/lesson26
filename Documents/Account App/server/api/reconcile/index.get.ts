export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const query = getQuery(event);
  const year = Number(query.year || new Date().getFullYear());
  const month = Number(query.month || new Date().getMonth() + 1);
  const range = monthRange(year, month);
  const admin = createAdminSupabaseClient();

  const { data: banks } = await admin
    .from("bank_accounts")
    .select("*, account:account_id(code, name)")
    .eq("company_id", ctx.company.id);

  const bankId = (query.bankAccountId as string) || banks?.[0]?.id;
  const bank = (banks ?? []).find((item) => item.id === bankId) ?? banks?.[0];
  if (!bank) {
    return { banks: [], bank: null, statementLines: [], bookLines: [], summary: null };
  }

  const { data: statementLines } = await admin
    .from("bank_statement_lines")
    .select("*")
    .eq("bank_account_id", bank.id)
    .gte("line_date", range.start)
    .lte("line_date", range.end)
    .order("line_date");

  const { data: entries } = await admin
    .from("journal_entries")
    .select("id, entry_date, memo, status")
    .eq("company_id", ctx.company.id)
    .eq("status", "posted")
    .gte("entry_date", range.start)
    .lte("entry_date", range.end);

  const entryIds = (entries ?? []).map((entry) => entry.id);
  const { data: bookLines } = entryIds.length
    ? await admin
        .from("journal_lines")
        .select("id, entry_id, debit, credit, description")
        .eq("account_id", bank.account_id)
        .in("entry_id", entryIds)
    : { data: [] };

  const matchedIds = new Set(
    (statementLines ?? []).map((line) => line.matched_journal_line_id).filter(Boolean),
  );

  const balances = await accountBalances(ctx.company.id, range.end);
  const bankTotal = balances.get(bank.account_id) ?? { debit: 0, credit: 0 };
  const bookBalance = signedBalance("asset", bankTotal.debit, bankTotal.credit);

  const { data: reconciliation } = await admin
    .from("reconciliations")
    .select("*")
    .eq("bank_account_id", bank.id)
    .eq("period_year", year)
    .eq("period_month", month)
    .maybeSingle();

  const unmatchedStatement = (statementLines ?? []).filter((line) => line.status !== "matched");
  const outstandingIn = money(
    unmatchedStatement.filter((line) => money(line.amount) > 0).reduce((sum, line) => sum + money(line.amount), 0),
  );
  const outstandingOut = money(
    unmatchedStatement.filter((line) => money(line.amount) < 0).reduce((sum, line) => sum + Math.abs(money(line.amount)), 0),
  );
  const statementBalance = money(reconciliation?.statement_balance ?? 0);
  const adjusted = money(bookBalance + outstandingIn - outstandingOut);

  return {
    banks: banks ?? [],
    bank,
    year,
    month,
    statementLines: statementLines ?? [],
    bookLines: (bookLines ?? []).map((line) => {
      const entry = (entries ?? []).find((item) => item.id === line.entry_id);
      return {
        ...line,
        date: entry?.entry_date,
        memo: entry?.memo,
        amount: money(money(line.debit) - money(line.credit)),
        matched: matchedIds.has(line.id),
      };
    }),
    summary: {
      bookBalance,
      statementBalance,
      outstandingIn,
      outstandingOut,
      adjusted,
      difference: money(statementBalance - adjusted),
      status: reconciliation?.status ?? "open",
    },
  };
});
