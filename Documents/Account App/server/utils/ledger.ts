type JournalLineInput = {
  accountId: string;
  debit?: number;
  credit?: number;
  description?: string;
};

export async function postJournal(options: {
  companyId: string;
  date: string;
  memo?: string;
  sourceType: string;
  sourceId?: string | null;
  createdBy: string;
  lines: JournalLineInput[];
}) {
  await assertPeriodOpen(options.companyId, options.date);

  const lines = options.lines.map((line) => ({
    account_id: line.accountId,
    debit: money(line.debit),
    credit: money(line.credit),
    description: line.description ?? options.memo ?? null,
  }));

  const debit = money(lines.reduce((sum, line) => sum + line.debit, 0));
  const credit = money(lines.reduce((sum, line) => sum + line.credit, 0));
  if (debit !== credit || debit <= 0) {
    throw createError({ statusCode: 400, statusMessage: "分錄借貸不平衡" });
  }

  const admin = createAdminSupabaseClient();
  const { data: entry, error } = await admin
    .from("journal_entries")
    .insert({
      company_id: options.companyId,
      entry_date: options.date,
      memo: options.memo ?? null,
      source_type: options.sourceType,
      source_id: options.sourceId ?? null,
      created_by: options.createdBy,
      status: "posted",
    })
    .select("id")
    .single();

  if (error || !entry) {
    throw createError({ statusCode: 500, statusMessage: "無法過賬" });
  }

  const { error: lineError } = await admin.from("journal_lines").insert(
    lines.map((line) => ({
      ...line,
      entry_id: entry.id,
      company_id: options.companyId,
    })),
  );

  if (lineError) {
    await admin.from("journal_entries").delete().eq("id", entry.id);
    throw createError({ statusCode: 500, statusMessage: "無法寫入分錄" });
  }

  return entry.id as string;
}

export async function voidJournal(options: {
  companyId: string;
  entryId: string;
  reason: string;
  createdBy: string;
}) {
  const admin = createAdminSupabaseClient();
  const { data: entry } = await admin
    .from("journal_entries")
    .select("id, entry_date, memo, status")
    .eq("company_id", options.companyId)
    .eq("id", options.entryId)
    .maybeSingle();

  if (!entry || entry.status === "void") {
    throw createError({ statusCode: 404, statusMessage: "找不到可作廢分錄" });
  }

  const { data: lines } = await admin
    .from("journal_lines")
    .select("account_id, debit, credit, description")
    .eq("entry_id", entry.id);

  const reverseId = await postJournal({
    companyId: options.companyId,
    date: entry.entry_date,
    memo: `作廢：${options.reason}`,
    sourceType: "void",
    sourceId: entry.id,
    createdBy: options.createdBy,
    lines: (lines ?? []).map((line) => ({
      accountId: line.account_id,
      debit: money(line.credit),
      credit: money(line.debit),
      description: line.description ?? undefined,
    })),
  });

  await admin
    .from("journal_entries")
    .update({
      status: "void",
      voided_at: new Date().toISOString(),
      void_reason: options.reason,
    })
    .eq("id", entry.id);

  return reverseId;
}

export async function accountBalances(companyId: string, asOf?: string, from?: string) {
  const admin = createAdminSupabaseClient();
  let entryQuery = admin
    .from("journal_entries")
    .select("id")
    .eq("company_id", companyId)
    .eq("status", "posted");

  if (asOf) entryQuery = entryQuery.lte("entry_date", asOf);
  if (from) entryQuery = entryQuery.gte("entry_date", from);

  const { data: entries, error: entryError } = await entryQuery;
  if (entryError) {
    throw createError({ statusCode: 500, statusMessage: "無法計算科目結餘" });
  }

  const entryIds = (entries ?? []).map((entry) => entry.id);
  if (!entryIds.length) {
    return new Map<string, { debit: number; credit: number }>();
  }

  const { data, error } = await admin
    .from("journal_lines")
    .select("account_id, debit, credit")
    .eq("company_id", companyId)
    .in("entry_id", entryIds);

  if (error) {
    throw createError({ statusCode: 500, statusMessage: "無法計算科目結餘" });
  }

  const totals = new Map<string, { debit: number; credit: number }>();
  for (const line of data ?? []) {
    const current = totals.get(line.account_id) ?? { debit: 0, credit: 0 };
    current.debit = money(current.debit + money(line.debit));
    current.credit = money(current.credit + money(line.credit));
    totals.set(line.account_id, current);
  }
  return totals;
}

export function signedBalance(type: string, debit: number, credit: number) {
  if (type === "asset" || type === "expense") return money(debit - credit);
  return money(credit - debit);
}
