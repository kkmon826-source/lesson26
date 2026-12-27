export default defineEventHandler(async (event) => {
  await requireUser(event);
  const body = await readBody<{ password?: string }>(event);
  const password = body?.password ?? "";

  if (password.length < 8) {
    throw createError({ statusCode: 400, statusMessage: "密碼最少 8 個字" });
  }

  const supabase = createServerSupabaseClient(event);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw createError({ statusCode: 400, statusMessage: "未能更新密碼，請重新申請重設連結" });
  }

  return { ok: true };
});
