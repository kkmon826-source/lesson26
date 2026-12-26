export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("invoices")
    .select("*, contact:contact_id(name, email)")
    .eq("company_id", ctx.company.id)
    .order("issue_date", { ascending: false });
  const today = isoDate(new Date());
  return {
    invoices: (data ?? []).map((invoice) => ({
      ...invoice,
      outstanding: money(invoice.total - invoice.amount_paid),
      overdue: ["sent", "partial"].includes(invoice.status) && invoice.due_date < today,
    })),
  };
});
