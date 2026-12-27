function safeNextPath(value: unknown) {
  if (typeof value !== "string") return "/reset-password";
  if (!value.startsWith("/") || value.startsWith("//")) return "/reset-password";
  return value;
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const next = safeNextPath(query.next);
  const code = typeof query.code === "string" ? query.code : "";
  const tokenHash = typeof query.token_hash === "string" ? query.token_hash : "";
  const type = typeof query.type === "string" ? query.type : "";
  const supabase = createServerSupabaseClient(event);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return sendRedirect(event, "/reset-password?error=invalid");
    }
    return sendRedirect(event, next);
  }

  if (tokenHash && type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    if (error) {
      return sendRedirect(event, "/reset-password?error=invalid");
    }
    return sendRedirect(event, next);
  }

  return sendRedirect(event, "/reset-password?error=invalid");
});
