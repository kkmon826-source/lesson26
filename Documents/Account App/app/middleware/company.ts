export default defineNuxtRouteMiddleware(async () => {
  try {
    const session = unwrapSession(await useRequestFetch()("/api/auth/me"));
    if (!session?.user) return navigateTo("/login");
    if (!session.company) return navigateTo("/companies/new");
  } catch {
    return navigateTo("/login");
  }
});
