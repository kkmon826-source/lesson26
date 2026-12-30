export default defineNuxtRouteMiddleware(async (to) => {
  try {
    const session = unwrapSession(await useRequestFetch()("/api/auth/me"));
    if (!session?.user) return navigateTo("/login");
    if (!session.company) return navigateTo("/companies/new");
    const billing = await useRequestFetch()<{ billing: { access: boolean } }>("/api/billing");
    if (!billing.billing.access && to.path !== "/app/billing") {
      return navigateTo("/app/billing");
    }
  } catch {
    return navigateTo("/login");
  }
});
