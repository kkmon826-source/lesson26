export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event);
  const body = await readBody<{ question?: string }>(event);
  const question = body.question?.trim() ?? "";
  if (!question) {
    throw createError({ statusCode: 400, statusMessage: "請輸入問題" });
  }

  const snapshot = await buildAssistantSnapshot(
    ctx.company.id,
    ctx.company.name,
    ctx.company.year_end_month,
    ctx.company.year_end_day,
  );
  const answer = await askAccountingAssistant(question, snapshot);
  return { answer, snapshot };
});
