export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const query = getQuery(event);
  const admin = createAdminSupabaseClient();
  let request = admin
    .from("ledger_transactions")
    .select("*, category:category_account_id(code, name), payment:payment_account_id(code, name), contact:contact_id(name)")
    .eq("company_id", ctx.company.id)
    .order("txn_date", { ascending: false });

  if (typeof query.month === "string" && query.month) {
    const [year, month] = query.month.split("-").map(Number);
    const range = monthRange(year, month);
    request = request.gte("txn_date", range.start).lte("txn_date", range.end);
  }
  if (typeof query.kind === "string" && query.kind) {
    request = request.eq("kind", query.kind);
  }

  const { data, error } = await request;
  if (error) {
    throw createError({ statusCode: 500, statusMessage: "無法讀取收支" });
  }
  return { transactions: data ?? [] };
});
