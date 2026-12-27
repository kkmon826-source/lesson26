export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;
  const publicAuthPages = new Set(["/login", "/register", "/forgot-password", "/reset-password"]);
  if (!path.startsWith("/api/") && !path.startsWith("/app") && !publicAuthPages.has(path)) {
    return;
  }

  const config = useRuntimeConfig();
  if (!config.public.supabaseUrl || !config.public.supabasePublishableKey) {
    return;
  }

  try {
    const supabase = createServerSupabaseClient(event);
    await supabase.auth.getClaims();
  } catch {
    // Session refresh should not block public pages.
  }
});
