export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const form = await readMultipartFormData(event);
  const file = form?.find((item) => item.name === "file" && item.filename);
  if (!file?.data || !file.filename) {
    throw createError({ statusCode: 400, statusMessage: "請影相或選擇單據" });
  }
  if (file.data.length > 8 * 1024 * 1024) {
    throw createError({ statusCode: 400, statusMessage: "相片太大，請用細啲嘅相" });
  }

  const scanned = await scanReceiptImage({ data: file.data, type: file.type });
  const accounts = await loadAccounts(ctx.company.id);
  const categoryCode = guessAccountCode(scanned.kind, `${scanned.categoryHint} ${scanned.merchant} ${scanned.memo}`);
  const paymentCode = guessPaymentCode(scanned.paymentHint);
  const category = accounts.find((item) => item.code === categoryCode) ?? accounts.find((item) => item.code === (scanned.kind === "income" ? "4000" : "7900"));
  const payment = accounts.find((item) => item.code === paymentCode) ?? accounts.find((item) => item.subtype === "bank");

  return {
    scan: scanned,
    categoryAccountId: category?.id ?? "",
    categoryName: category?.name ?? "",
    paymentAccountId: payment?.id ?? "",
    paymentName: payment?.name ?? "",
    companyId: ctx.company.id,
  };
});
