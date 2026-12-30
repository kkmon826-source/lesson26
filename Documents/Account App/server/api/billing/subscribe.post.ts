export default defineEventHandler(async (event) => {
  const { user, company } = await requireCompany(event, { owner: true, skipBilling: true });
  const body = await readBody<{ plan?: string }>(event);
  const plan = body?.plan === "yearly" ? "yearly" : body?.plan === "monthly" ? "monthly" : null;

  if (!plan) {
    throw createError({ statusCode: 400, statusMessage: "請選擇月費或者年費" });
  }

  const billing = await startSubscription(company.id, user.id, plan);
  return { billing };
});
