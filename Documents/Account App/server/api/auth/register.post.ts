export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";

  if (!email || password.length < 8) {
    throw createError({
      statusCode: 400,
      statusMessage: "請輸入電郵，密碼最少 8 個字",
    });
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    throw createError({
      statusCode: 400,
      statusMessage: error?.message?.includes("already") ? "呢個電郵已經註冊" : "註冊失敗",
    });
  }

  const supabase = createServerSupabaseClient(event);
  const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
  if (loginError) {
    throw createError({ statusCode: 500, statusMessage: "註冊成功，但未能自動登入" });
  }

  const user = { id: data.user.id, email };
  await acceptPendingInvites(user);
  return { user };
});
