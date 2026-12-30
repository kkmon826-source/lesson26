export default defineEventHandler(async (event) => {
  const { user, company } = await requireCompany(event, { owner: true, skipBilling: true });
  const billing = await cancelSubscription(company.id, user.id);
  return { billing };
});
