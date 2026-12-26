export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  await acceptPendingInvites(user);
  return { memberships: await listMemberships(user.id) };
});
