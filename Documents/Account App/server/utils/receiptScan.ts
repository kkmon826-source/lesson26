type ScanResult = {
  kind: "income" | "expense";
  date: string;
  amount: number;
  merchant: string;
  memo: string;
  categoryHint: string;
  paymentHint: string;
};

function extractJson(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function scanReceiptImage(file: { data: Buffer; type?: string | null }): Promise<ScanResult> {
  const config = useRuntimeConfig();
  const key = config.openrouterApiKey;
  if (!key) {
    throw createError({ statusCode: 500, statusMessage: "尚未設定 AI 金鑰" });
  }

  const mime = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
  const dataUrl = `data:${mime};base64,${file.data.toString("base64")}`;
  const models = ["google/gemini-2.5-flash", "openai/gpt-4o-mini"];
  let lastError = "未能讀取單據";

  for (const model of models) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "你係香港小店記帳助手。讀呢張收據或發票相片，只回 JSON，唔好其他文字。格式：{\"kind\":\"expense\"或\"income\",\"date\":\"YYYY-MM-DD\",\"amount\":數字,\"merchant\":\"店名或客戶\",\"memo\":\"簡短說明\",\"categoryHint\":\"例如交通、租金、銷售\",\"paymentHint\":\"現金或銀行或八達通\"}。如果睇唔到日期就用今日。金額用港幣數字。一般收據當支出。",
              },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    } | null;

    if (!response.ok) {
      lastError = payload?.error?.message || lastError;
      continue;
    }

    const parsed = extractJson(payload?.choices?.[0]?.message?.content || "");
    if (!parsed) {
      lastError = "AI 未能整理單據內容";
      continue;
    }

    const today = new Date().toISOString().slice(0, 10);
    const amount = Number(parsed.amount);
    return {
      kind: parsed.kind === "income" ? "income" : "expense",
      date: typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : today,
      amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0,
      merchant: typeof parsed.merchant === "string" ? parsed.merchant : "",
      memo: typeof parsed.memo === "string" ? parsed.memo : "",
      categoryHint: typeof parsed.categoryHint === "string" ? parsed.categoryHint : "",
      paymentHint: typeof parsed.paymentHint === "string" ? parsed.paymentHint : "",
    };
  }

  throw createError({ statusCode: 502, statusMessage: lastError });
}
