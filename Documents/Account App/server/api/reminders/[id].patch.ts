export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const body = await readBody<{ status?: string; overrideDueDate?: string }>(event);
  const admin = createAdminSupabaseClient();
  const patch: Record<string, string | null> = {};
  if (body.status === "done" || body.status === "open") patch.status = body.status;
  if (body.overrideDueDate !== undefined) patch.override_due_date = body.overrideDueDate || null;

  const { data, error } = await admin
    .from("reminders")
    .update(patch)
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) {
    throw createError({ statusCode: 404, statusMessage: "找不到提醒" });
  }
  return { reminder: data };
});
