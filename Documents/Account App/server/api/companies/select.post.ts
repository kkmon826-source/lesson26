export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const body = await readBody<{ companyId?: string }>(event);
  const memberships = await listMemberships(user.id);
  const selected = memberships.find((item) => item.company.id === body.companyId);
  if (!selected) {
    throw createError({ statusCode: 404, statusMessage: "你唔屬於呢間公司" });
  }
  setCompanyCookie(event, selected.company.id);
  return selected;
});
