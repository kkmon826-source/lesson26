export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!invoice || invoice.status !== "draft") {
    throw createError({ statusCode: 409, statusMessage: "只有草稿發票可以發出" });
  }

  const { data: lines } = await admin.from("invoice_lines").select("*").eq("invoice_id", id);
  const ar = await accountByCode(ctx.company.id, "1100");
  const grouped = new Map<string, number>();
  for (const line of lines ?? []) {
    grouped.set(line.account_id, money((grouped.get(line.account_id) ?? 0) + money(line.amount)));
  }

  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: invoice.issue_date,
    memo: `發票 ${invoice.number}`,
    sourceType: "invoice",
    sourceId: invoice.id,
    createdBy: ctx.user.id,
    lines: [
      { accountId: ar.id, debit: money(invoice.total) },
      ...[...grouped.entries()].map(([accountId, amount]) => ({ accountId, credit: amount })),
    ],
  });

  await admin
    .from("invoices")
    .update({ status: "sent", journal_entry_id: entryId })
    .eq("id", invoice.id);

  return { ok: true };
});
