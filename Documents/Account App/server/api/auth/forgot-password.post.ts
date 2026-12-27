export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string }>(event);
  const email = body?.email?.trim().toLowerCase() ?? "";

  if (!email) {
    throw createError({ statusCode: 400, statusMessage: "請輸入電郵" });
  }

  const origin = getRequestURL(event).origin;
  const redirectTo = `${origin}/api/auth/callback?next=${encodeURIComponent("/reset-password")}`;
  const supabase = createServerSupabaseClient(event);
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error?.status === 429) {
    throw createError({ statusCode: 429, statusMessage: "嘗試次數太多，請稍後再試" });
  }
  if (error && error.status && error.status >= 500) {
    throw createError({ statusCode: 502, statusMessage: "未能寄出重設電郵" });
  }

  return { ok: true };
});
