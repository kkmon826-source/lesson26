export default defineEventHandler(async (event) => {
  const { company, role } = await requireCompany(event, { skipBilling: true });
  const billing = await getBillingSummary(company.id);
  return { billing, role };
});
