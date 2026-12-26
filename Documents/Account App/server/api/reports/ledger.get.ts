export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const accountId = String(getQuery(event).accountId || "");
  const admin = createAdminSupabaseClient();
  const { data: lines } = await admin
    .from("journal_lines")
    .select("id, debit, credit, description, entry_id")
    .eq("company_id", ctx.company.id)
    .eq("account_id", accountId)
    .order("id");

  const entryIds = [...new Set((lines ?? []).map((line) => line.entry_id))];
  const { data: entries } = entryIds.length
    ? await admin
        .from("journal_entries")
        .select("id, entry_date, memo, status, source_type")
        .in("id", entryIds)
        .eq("status", "posted")
    : { data: [] };

  const entryMap = new Map((entries ?? []).map((entry) => [entry.id, entry]));
  return {
    lines: (lines ?? [])
      .filter((line) => entryMap.has(line.entry_id))
      .map((line) => ({ ...line, entry: entryMap.get(line.entry_id) })),
  };
});
