export default defineNuxtRouteMiddleware(async () => {
  try {
    const session = unwrapSession(await useRequestFetch()("/api/auth/me"));
    if (!session?.user) return;
    return navigateTo(session.company ? "/app" : "/companies/new");
  } catch {
    return;
  }
});
