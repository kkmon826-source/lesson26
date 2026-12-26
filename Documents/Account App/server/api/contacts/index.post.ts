export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const body = await readBody<{
    kind?: string;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
  }>(event);
  const name = body.name?.trim() ?? "";
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: "請輸入名稱" });
  }
  const kind = body.kind === "supplier" || body.kind === "both" ? body.kind : "customer";
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("contacts")
    .insert({
      company_id: ctx.company.id,
      kind,
      name,
      email: body.email?.trim() || null,
      phone: body.phone?.trim() || null,
      address: body.address?.trim() || null,
    })
    .select("*")
    .single();
  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: "無法儲存聯絡人" });
  }
  return { contact: data };
});
