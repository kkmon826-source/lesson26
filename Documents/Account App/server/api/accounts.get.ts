export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  return { accounts: await loadAccounts(ctx.company.id) };
});
