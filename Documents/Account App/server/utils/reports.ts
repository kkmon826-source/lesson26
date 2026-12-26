export async function loadAccounts(companyId: string) {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("accounts")
    .select("id, code, name, type, subtype")
    .eq("company_id", companyId)
    .order("code");

  if (error) {
    throw createError({ statusCode: 500, statusMessage: "無法讀取會計科目" });
  }
  return data ?? [];
}

export async function buildTrialBalance(companyId: string, asOf: string) {
  const accounts = await loadAccounts(companyId);
  const totals = await accountBalances(companyId, asOf);
  const rows = accounts.map((account) => {
    const total = totals.get(account.id) ?? { debit: 0, credit: 0 };
    const net = money(total.debit - total.credit);
    return {
      ...account,
      debit: net > 0 ? net : 0,
      credit: net < 0 ? money(-net) : 0,
    };
  });
  const debit = money(rows.reduce((sum, row) => sum + row.debit, 0));
  const credit = money(rows.reduce((sum, row) => sum + row.credit, 0));
  return { asOf, rows, debit, credit, balanced: debit === credit };
}

export async function buildProfitAndLoss(companyId: string, from: string, to: string) {
  const accounts = await loadAccounts(companyId);
  const totals = await accountBalances(companyId, to, from);
  const income = accounts
    .filter((account) => account.type === "income")
    .map((account) => {
      const total = totals.get(account.id) ?? { debit: 0, credit: 0 };
      return { ...account, amount: signedBalance("income", total.debit, total.credit) };
    })
    .filter((row) => row.amount !== 0);
  const expenses = accounts
    .filter((account) => account.type === "expense")
    .map((account) => {
      const total = totals.get(account.id) ?? { debit: 0, credit: 0 };
      return { ...account, amount: signedBalance("expense", total.debit, total.credit) };
    })
    .filter((row) => row.amount !== 0);

  const incomeTotal = money(income.reduce((sum, row) => sum + row.amount, 0));
  const expenseTotal = money(expenses.reduce((sum, row) => sum + row.amount, 0));
  return {
    from,
    to,
    income,
    expenses,
    incomeTotal,
    expenseTotal,
    profit: money(incomeTotal - expenseTotal),
  };
}

export async function buildBalanceSheet(
  companyId: string,
  asOf: string,
  yearEndMonth: number,
  yearEndDay: number,
) {
  const accounts = await loadAccounts(companyId);
  const totals = await accountBalances(companyId, asOf);
  const year = fiscalYearRange(asOf, yearEndMonth, yearEndDay);
  const pnl = await buildProfitAndLoss(companyId, year.start, asOf);

  const section = (type: string) =>
    accounts
      .filter((account) => account.type === type)
      .map((account) => {
        const total = totals.get(account.id) ?? { debit: 0, credit: 0 };
        return { ...account, amount: signedBalance(type, total.debit, total.credit) };
      })
      .filter((row) => row.amount !== 0);

  const assets = section("asset");
  const liabilities = section("liability");
  const equity = section("equity");
  const assetTotal = money(assets.reduce((sum, row) => sum + row.amount, 0));
  const liabilityTotal = money(liabilities.reduce((sum, row) => sum + row.amount, 0));
  const equityBase = money(equity.reduce((sum, row) => sum + row.amount, 0));
  const equityTotal = money(equityBase + pnl.profit);

  return {
    asOf,
    assets,
    liabilities,
    equity,
    currentEarnings: pnl.profit,
    assetTotal,
    liabilityTotal,
    equityTotal,
    balanced: assetTotal === money(liabilityTotal + equityTotal),
  };
}

export function toCsv(rows: Array<Array<string | number>>) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "");
          return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
        })
        .join(","),
    )
    .join("\n");
}
