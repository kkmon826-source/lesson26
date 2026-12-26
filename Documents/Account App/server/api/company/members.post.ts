export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { owner: true });
  const body = await readBody<{ email?: string; role?: string }>(event);
  const email = body.email?.trim().toLowerCase() ?? "";
  const role = body.role === "viewer" ? "viewer" : "bookkeeper";
  if (!email) {
    throw createError({ statusCode: 400, statusMessage: "請輸入電郵" });
  }

  const admin = createAdminSupabaseClient();
  const { data: listed } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = listed.users.find((user) => user.email?.toLowerCase() === email);

  if (existing) {
    await admin.from("company_members").upsert(
      { company_id: ctx.company.id, user_id: existing.id, role },
      { onConflict: "company_id,user_id" },
    );
    return { added: true };
  }

  await admin.from("company_invites").insert({
    company_id: ctx.company.id,
    email,
    role,
    invited_by: ctx.user.id,
  });
  return { invited: true };
});
