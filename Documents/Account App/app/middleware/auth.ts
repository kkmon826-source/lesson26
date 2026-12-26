export default defineNuxtRouteMiddleware(async () => {
  try {
    const session = unwrapSession(await useRequestFetch()("/api/auth/me"));
    if (!session?.user) return navigateTo("/login");
  } catch {
    return navigateTo("/login");
  }
});
