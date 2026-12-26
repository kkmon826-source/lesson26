export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const query = getQuery(event);
  const type = String(query.type || "pnl");
  const today = isoDate(new Date());
  const from = String(query.from || `${today.slice(0, 8)}01`);
  const to = String(query.to || today);
  const asOf = String(query.asOf || today);

  let rows: Array<Array<string | number>> = [];
  if (type === "trial") {
    const report = await buildTrialBalance(ctx.company.id, asOf);
    rows = [["科目", "名稱", "借方", "貸方"], ...report.rows.map((row) => [row.code, row.name, row.debit, row.credit])];
  } else if (type === "balance") {
    const report = await buildBalanceSheet(
      ctx.company.id,
      asOf,
      ctx.company.year_end_month,
      ctx.company.year_end_day,
    );
    rows = [
      ["類別", "科目", "金額"],
      ...report.assets.map((row) => ["資產", row.name, row.amount]),
      ...report.liabilities.map((row) => ["負債", row.name, row.amount]),
      ...report.equity.map((row) => ["權益", row.name, row.amount]),
      ["權益", "本期盈利", report.currentEarnings],
    ];
  } else {
    const report = await buildProfitAndLoss(ctx.company.id, from, to);
    rows = [
      ["類別", "科目", "金額"],
      ...report.income.map((row) => ["收入", row.name, row.amount]),
      ...report.expenses.map((row) => ["支出", row.name, row.amount]),
      ["總結", "盈利", report.profit],
    ];
  }

  setHeader(event, "Content-Type", "text/csv; charset=utf-8");
  setHeader(event, "Content-Disposition", `attachment; filename="${type}.csv"`);
  return `\uFEFF${toCsv(rows)}`;
});
