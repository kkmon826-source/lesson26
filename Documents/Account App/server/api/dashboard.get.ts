export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  await regenerateReminders(ctx.company);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const { start, end } = monthRange(year, month);
  const pnl = await buildProfitAndLoss(ctx.company.id, start, end);
  const sheet = await buildBalanceSheet(
    ctx.company.id,
    isoDate(now),
    ctx.company.year_end_month,
    ctx.company.year_end_day,
  );
  const bank = sheet.assets
    .filter((row) => row.subtype === "bank" || row.subtype === "cash")
    .reduce((sum, row) => sum + row.amount, 0);

  const admin = createAdminSupabaseClient();
  const { data: invoices } = await admin
    .from("invoices")
    .select("id, number, due_date, total, amount_paid, status, contact:contact_id(name)")
    .eq("company_id", ctx.company.id)
    .in("status", ["sent", "partial"]);
  const { data: reminders } = await admin
    .from("reminders")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("status", "open")
    .order("due_date")
    .limit(6);

  const today = isoDate(now);
  const unpaid = (invoices ?? []).map((invoice) => {
    const contact = Array.isArray(invoice.contact) ? invoice.contact[0] : invoice.contact;
    return {
      ...invoice,
      contactName: contact?.name || "客戶",
      outstanding: money(invoice.total - invoice.amount_paid),
      overdue: invoice.due_date < today,
    };
  });

  return {
    company: ctx.company,
    role: ctx.role,
    month: { start, end, income: pnl.incomeTotal, expense: pnl.expenseTotal, profit: pnl.profit },
    bankBalance: money(bank),
    unpaid,
    reminders: reminders ?? [],
  };
});
