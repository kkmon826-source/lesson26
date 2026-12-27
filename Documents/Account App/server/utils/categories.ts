const EXPENSE_HINTS: Array<{ code: string; words: string[] }> = [
  { code: "5000", words: ["貨", "入貨", "存貨", "材料", "批發", "cost"] },
  { code: "6000", words: ["租", "rent"] },
  { code: "6100", words: ["薪", "人工", "工資", "salary", "wage"] },
  { code: "6200", words: ["強積金", "mpf"] },
  { code: "6300", words: ["電費", "水費", "煤氣", "水電", "電燈", "clp", "中電", "港燈"] },
  { code: "6400", words: ["電話", "上網", "寬頻", "通訊", "mobile", "csl", "smartone", "3hk"] },
  { code: "6500", words: ["的士", "港鐵", "巴士", "交通", "車費", "uber", "taxi", "油費", "泊車"] },
  { code: "6600", words: ["文具", "辦公室", "打印", "紙張", "office"] },
  { code: "6700", words: ["會計", "律師", "核數", "專業", "顧問"] },
  { code: "6800", words: ["手續費", "銀行費", "bank fee"] },
  { code: "6900", words: ["廣告", "推廣", "市場", "facebook", "google ads"] },
  { code: "7000", words: ["保險", "insurance"] },
];

const INCOME_HINTS: Array<{ code: string; words: string[] }> = [
  { code: "4100", words: ["服務", "顧問", "設計", "維修", "service"] },
  { code: "4900", words: ["其他收入", "利息", "退款"] },
];

export function guessAccountCode(kind: "income" | "expense", hint: string) {
  const text = hint.toLowerCase();
  const rules = kind === "income" ? INCOME_HINTS : EXPENSE_HINTS;
  const matched = rules.find((rule) => rule.words.some((word) => text.includes(word.toLowerCase())));
  if (matched) return matched.code;
  return kind === "income" ? "4000" : "7900";
}

export function guessPaymentCode(hint: string) {
  const text = hint.toLowerCase();
  if (["現金", "cash", "八達通", "octopus"].some((word) => text.includes(word))) return "1010";
  return "1000";
}
