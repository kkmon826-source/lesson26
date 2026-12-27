export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("quotations")
    .select("*, contact:contact_id(name)")
    .eq("company_id", ctx.company.id)
    .order("issue_date", { ascending: false });

  if (error) {
    throw createError({ statusCode: 500, statusMessage: "未能讀取報價單，請先更新資料庫" });
  }

  return { quotes: data ?? [] };
});
