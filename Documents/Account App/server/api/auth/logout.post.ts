export default defineEventHandler(async (event) => {
  const supabase = createServerSupabaseClient(event);
  await supabase.auth.signOut();
  deleteCookie(event, "acct_company", { path: "/" });
  return { ok: true };
});
