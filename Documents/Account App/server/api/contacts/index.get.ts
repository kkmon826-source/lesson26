export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("contacts")
    .select("*")
    .eq("company_id", ctx.company.id)
    .order("name");
  return { contacts: data ?? [] };
});
