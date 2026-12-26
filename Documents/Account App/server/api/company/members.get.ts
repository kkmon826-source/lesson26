export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const admin = createAdminSupabaseClient();
  const { data: members } = await admin
    .from("company_members")
    .select("user_id, role, created_at")
    .eq("company_id", ctx.company.id);
  const { data: invites } = await admin
    .from("company_invites")
    .select("id, email, role, accepted_at, created_at")
    .eq("company_id", ctx.company.id)
    .is("accepted_at", null);

  const users = [];
  for (const member of members ?? []) {
    const { data } = await admin.auth.admin.getUserById(member.user_id);
    users.push({
      userId: member.user_id,
      email: data.user?.email ?? "",
      role: member.role,
    });
  }

  return { members: users, invites: invites ?? [], role: ctx.role };
});
