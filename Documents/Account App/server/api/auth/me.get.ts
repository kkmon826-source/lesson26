export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  await acceptPendingInvites(user);
  const memberships = await listMemberships(user.id);
  const selectedId = getCookie(event, "acct_company");
  const current =
    memberships.find((item) => item.company.id === selectedId) ?? memberships[0] ?? null;

  if (current) setCompanyCookie(event, current.company.id);

  return {
    user,
    memberships,
    company: current?.company ?? null,
    role: current?.role ?? null,
  };
});
