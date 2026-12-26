import type { H3Event } from "h3";

export type SessionUser = {
  id: string;
  email: string | null;
};

export async function requireUser(event: H3Event): Promise<SessionUser> {
  const supabase = createServerSupabaseClient(event);
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    throw createError({
      statusCode: 401,
      statusMessage: "請先登入",
    });
  }

  return {
    id: userId,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}

export async function acceptPendingInvites(user: SessionUser) {
  if (!user.email) return;
  const admin = createAdminSupabaseClient();
  const { data: invites } = await admin
    .from("company_invites")
    .select("id, company_id, role")
    .eq("email", user.email.toLowerCase())
    .is("accepted_at", null);

  for (const invite of invites ?? []) {
    await admin.from("company_members").upsert(
      {
        company_id: invite.company_id,
        user_id: user.id,
        role: invite.role,
      },
      { onConflict: "company_id,user_id" },
    );
    await admin
      .from("company_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id);
  }
}
