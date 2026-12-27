export default defineEventHandler(async () => {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("site_contact")
    .select("email, reply_method, reply_note, intro")
    .eq("owner_email", "acct.b.20261226155602@example.com")
    .maybeSingle();

  if (error || !data) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入聯絡資料",
    });
  }

  return { contact: data };
});
