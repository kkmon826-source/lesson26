export default defineEventHandler(async () => {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("site_settings")
    .select("brand_name")
    .eq("owner_email", "acct.b.20261226155602@example.com")
    .maybeSingle();

  if (error || !data) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入網站名稱",
    });
  }

  return { settings: data };
});
