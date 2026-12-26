export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = body?.email?.trim() ?? "";
  const password = body?.password ?? "";

  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: "請輸入電郵同密碼" });
  }

  const supabase = createServerSupabaseClient(event);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw createError({ statusCode: 401, statusMessage: "電郵或密碼不正確" });
  }

  const user = { id: data.user.id, email: data.user.email ?? email };
  await acceptPendingInvites(user);
  return { user };
});
