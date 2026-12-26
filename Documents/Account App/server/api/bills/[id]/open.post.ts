export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const admin = createAdminSupabaseClient();
  const { data: bill } = await admin
    .from("bills")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!bill || bill.status !== "draft") {
    throw createError({ statusCode: 409, statusMessage: "只有草稿賬單可以確認應付" });
  }
  const { data: lines } = await admin.from("bill_lines").select("*").eq("bill_id", id);
  const ap = await accountByCode(ctx.company.id, "2000");
  const grouped = new Map<string, number>();
  for (const line of lines ?? []) {
    grouped.set(line.account_id, money((grouped.get(line.account_id) ?? 0) + money(line.amount)));
  }
  const entryId = await postJournal({
    companyId: ctx.company.id,
    date: bill.issue_date,
    memo: `供應商賬單 ${bill.number}`,
    sourceType: "bill",
    sourceId: bill.id,
    createdBy: ctx.user.id,
    lines: [
      ...[...grouped.entries()].map(([accountId, amount]) => ({ accountId, debit: amount })),
      { accountId: ap.id, credit: money(bill.total) },
    ],
  });
  await admin.from("bills").update({ status: "open", journal_entry_id: entryId }).eq("id", bill.id);
  return { ok: true };
});
