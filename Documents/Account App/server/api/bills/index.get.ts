export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("bills")
    .select("*, contact:contact_id(name)")
    .eq("company_id", ctx.company.id)
    .order("issue_date", { ascending: false });
  return {
    bills: (data ?? []).map((bill) => ({
      ...bill,
      outstanding: money(bill.total - bill.amount_paid),
    })),
  };
});
