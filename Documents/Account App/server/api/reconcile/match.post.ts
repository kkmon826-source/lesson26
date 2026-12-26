function daysBetween(a: string, b: string) {
  return Math.abs(parseIsoDate(a).getTime() - parseIsoDate(b).getTime()) / 86400000;
}

export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    bankAccountId?: string;
    year?: number;
    month?: number;
    statementLineId?: string;
    journalLineId?: string;
  }>(event);

  const admin = createAdminSupabaseClient();
  const year = Number(body.year);
  const month = Number(body.month);
  const range = monthRange(year, month);

  if (body.statementLineId && body.journalLineId) {
    await admin
      .from("bank_statement_lines")
      .update({ matched_journal_line_id: body.journalLineId, status: "matched" })
      .eq("company_id", ctx.company.id)
      .eq("id", body.statementLineId);
    return { matched: 1 };
  }

  const { data: bank } = await admin
    .from("bank_accounts")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", body.bankAccountId)
    .maybeSingle();
  if (!bank) {
    throw createError({ statusCode: 404, statusMessage: "找不到銀行戶口" });
  }

  const { data: statementLines } = await admin
    .from("bank_statement_lines")
    .select("*")
    .eq("bank_account_id", bank.id)
    .eq("status", "unmatched")
    .gte("line_date", range.start)
    .lte("line_date", range.end);

  const { data: entries } = await admin
    .from("journal_entries")
    .select("id, entry_date")
    .eq("company_id", ctx.company.id)
    .eq("status", "posted")
    .gte("entry_date", range.start)
    .lte("entry_date", range.end);
  const entryMap = new Map((entries ?? []).map((entry) => [entry.id, entry.entry_date]));
  const { data: bookLines } = await admin
    .from("journal_lines")
    .select("id, entry_id, debit, credit")
    .eq("account_id", bank.account_id)
    .in("entry_id", [...entryMap.keys(), "00000000-0000-0000-0000-000000000000"]);

  const { data: already } = await admin
    .from("bank_statement_lines")
    .select("matched_journal_line_id")
    .eq("company_id", ctx.company.id)
    .not("matched_journal_line_id", "is", null);
  const used = new Set((already ?? []).map((line) => line.matched_journal_line_id));

  let matched = 0;
  for (const statement of statementLines ?? []) {
    const candidate = (bookLines ?? []).find((line) => {
      if (used.has(line.id)) return false;
      const amount = money(money(line.debit) - money(line.credit));
      const date = entryMap.get(line.entry_id);
      return date && money(statement.amount) === amount && daysBetween(statement.line_date, date) <= 3;
    });
    if (candidate) {
      used.add(candidate.id);
      await admin
        .from("bank_statement_lines")
        .update({ matched_journal_line_id: candidate.id, status: "matched" })
        .eq("id", statement.id);
      matched += 1;
    }
  }

  return { matched };
});
