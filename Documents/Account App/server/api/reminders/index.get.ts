export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  await regenerateReminders(ctx.company);
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("reminders")
    .select("*")
    .eq("company_id", ctx.company.id)
    .order("due_date");
  return {
    reminders: (data ?? []).map((item) => ({
      ...item,
      effectiveDueDate: item.override_due_date || item.due_date,
    })),
    disclaimer: "所有限期以稅務局、公司註冊處、積金局最新通知為準。你可以輸入通知書上嘅實際限期。",
  };
});
