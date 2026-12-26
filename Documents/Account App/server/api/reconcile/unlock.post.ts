export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { owner: true });
  const body = await readBody<{ year?: number; month?: number; reason?: string }>(event);
  const reason = body.reason?.trim() ?? "";
  if (!body.year || !body.month || !reason) {
    throw createError({ statusCode: 400, statusMessage: "解鎖要填寫原因" });
  }
  const admin = createAdminSupabaseClient();
  await admin
    .from("period_locks")
    .update({
      unlocked_at: new Date().toISOString(),
      unlocked_by: ctx.user.id,
      unlock_reason: reason,
    })
    .eq("company_id", ctx.company.id)
    .eq("year", body.year)
    .eq("month", body.month);
  return { ok: true };
});
