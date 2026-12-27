export async function nextDocNumber(companyId: string, table: "invoices" | "bills" | "quotations", prefix: string) {
  const admin = createAdminSupabaseClient();
  const year = new Date().getFullYear();
  const { count } = await admin
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("company_id", companyId)
    .like("number", `${prefix}-${year}-%`);
  return `${prefix}-${year}-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export function invoiceStatus(total: number, paid: number, current: string) {
  if (current === "void" || current === "draft") return current;
  if (paid <= 0) return current === "open" ? "open" : "sent";
  if (paid + 0.001 >= total) return "paid";
  return "partial";
}
