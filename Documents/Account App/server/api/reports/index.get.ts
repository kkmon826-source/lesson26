export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const query = getQuery(event);
  const type = String(query.type || "pnl");
  const today = isoDate(new Date());
  const from = String(query.from || `${today.slice(0, 8)}01`);
  const to = String(query.to || today);
  const asOf = String(query.asOf || today);

  if (type === "trial") {
    return { type, report: await buildTrialBalance(ctx.company.id, asOf), company: ctx.company };
  }
  if (type === "balance") {
    return {
      type,
      report: await buildBalanceSheet(
        ctx.company.id,
        asOf,
        ctx.company.year_end_month,
        ctx.company.year_end_day,
      ),
      company: ctx.company,
    };
  }
  return {
    type: "pnl",
    report: await buildProfitAndLoss(ctx.company.id, from, to),
    company: ctx.company,
  };
});
