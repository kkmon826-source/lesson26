export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const body = await readBody<{ reason?: string }>(event);
  const reason = body.reason?.trim() || "用家作廢";
  const admin = createAdminSupabaseClient();
  const { data: txn } = await admin
    .from("ledger_transactions")
    .select("*")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();

  if (!txn || txn.status === "void") {
    throw createError({ statusCode: 404, statusMessage: "找不到收支紀錄" });
  }
  if (!txn.journal_entry_id) {
    throw createError({ statusCode: 409, statusMessage: "呢筆紀錄未過賬" });
  }

  await voidJournal({
    companyId: ctx.company.id,
    entryId: txn.journal_entry_id,
    reason,
    createdBy: ctx.user.id,
  });

  await admin
    .from("ledger_transactions")
    .update({ status: "void", void_reason: reason })
    .eq("id", txn.id);

  return { ok: true };
});
