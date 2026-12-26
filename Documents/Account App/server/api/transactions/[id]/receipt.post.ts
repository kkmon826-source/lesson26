export default defineEventHandler(async (event) => {
  const ctx = await requireCompany(event, { write: true });
  const id = getRouterParam(event, "id");
  const form = await readMultipartFormData(event);
  const file = form?.find((item) => item.name === "file" && item.filename);
  if (!file?.data || !file.filename) {
    throw createError({ statusCode: 400, statusMessage: "請選擇收據檔案" });
  }

  const admin = createAdminSupabaseClient();
  const { data: txn } = await admin
    .from("ledger_transactions")
    .select("id")
    .eq("company_id", ctx.company.id)
    .eq("id", id)
    .maybeSingle();
  if (!txn) {
    throw createError({ statusCode: 404, statusMessage: "找不到收支紀錄" });
  }

  const path = `${ctx.company.id}/${txn.id}/${Date.now()}-${file.filename}`;
  const { error } = await admin.storage.from("acct-files").upload(path, file.data, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) {
    throw createError({ statusCode: 500, statusMessage: "無法上載收據" });
  }

  const { data: attachment } = await admin
    .from("attachments")
    .insert({
      company_id: ctx.company.id,
      transaction_id: txn.id,
      storage_path: path,
      file_name: file.filename,
      mime_type: file.type || null,
    })
    .select("*")
    .single();

  return { attachment };
});
