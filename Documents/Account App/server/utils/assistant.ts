export async function buildAssistantSnapshot(
  companyId: string,
  companyName: string,
  yearEndMonth = 3,
  yearEndDay = 31,
) {
  const today = isoDate(new Date());
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const range = monthRange(year, month);
  const pnl = await buildProfitAndLoss(companyId, range.start, range.end);
  const sheet = await buildBalanceSheet(companyId, today, yearEndMonth, yearEndDay);
  const admin = createAdminSupabaseClient();
  const { data: invoices } = await admin
    .from("invoices")
    .select("number, due_date, total, amount_paid, status")
    .eq("company_id", companyId)
    .in("status", ["sent", "partial"]);
  const { data: reminders } = await admin
    .from("reminders")
    .select("title, due_date, override_due_date, status")
    .eq("company_id", companyId)
    .eq("status", "open")
    .order("due_date")
    .limit(5);
  const { data: recs } = await admin
    .from("reconciliations")
    .select("period_year, period_month, status")
    .eq("company_id", companyId)
    .eq("status", "open");

  return {
    companyName,
    today,
    monthIncome: pnl.incomeTotal,
    monthExpense: pnl.expenseTotal,
    monthProfit: pnl.profit,
    topExpenses: [...pnl.expenses].sort((a, b) => b.amount - a.amount).slice(0, 5),
    cashOnHand: sheet.assets
      .filter((row) => row.subtype === "bank" || row.subtype === "cash")
      .reduce((sum, row) => sum + row.amount, 0),
    bankAndCash: sheet.assets
      .filter((row) => row.subtype === "bank" || row.subtype === "cash")
      .map((row) => ({ name: row.name, amount: row.amount })),
    unpaidInvoices: (invoices ?? []).map((invoice) => ({
      number: invoice.number,
      dueDate: invoice.due_date,
      outstanding: money(invoice.total - invoice.amount_paid),
    })),
    nextReminders: (reminders ?? []).map((item) => ({
      title: item.title,
      dueDate: item.override_due_date || item.due_date,
    })),
    openReconciliations: recs ?? [],
  };
}

export async function askAccountingAssistant(question: string, snapshot: unknown) {
  const config = useRuntimeConfig();
  const key = config.openrouterApiKey;
  if (!key) {
    throw createError({ statusCode: 500, statusMessage: "尚未設定 AI 金鑰" });
  }

  const models = [
    "google/gemini-2.5-flash",
    "x-ai/grok-4-fast",
    "deepseek/deepseek-chat",
    "openai/gpt-4o-mini",
  ];

  let lastError = "AI 暫時未能回答";

  for (const model of models) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "你係香港小店助手，對方可能完全唔識會計。只用下面 JSON 入面嘅數字回答，唔好估數，唔好改賬。用簡單繁體中文，好似 WhatsApp 傾偈。用戶問「我而家有幾多錢」就答 cashOnHand。用戶問賺咗幾多就答 monthProfit。唔好用借貸、科目呢類會計術語。如果問題涉及報稅策略、可唔可以扣稅、審計意見，就請用戶問執業會計師。如果用戶問其他公司資料，要拒絕。",
          },
          {
            role: "user",
            content: `公司數據：${JSON.stringify(snapshot)}\n\n問題：${question}`,
          },
        ],
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    } | null;

    if (response.ok) {
      return payload?.choices?.[0]?.message?.content?.trim() || "我而家未能整理到答案。";
    }

    lastError = payload?.error?.message || lastError;
  }

  throw createError({
    statusCode: 502,
    statusMessage: lastError,
  });
}
