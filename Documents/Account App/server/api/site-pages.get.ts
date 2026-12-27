export default defineEventHandler(async (event) => {
  const slug = String(getQuery(event).slug || "");
  if (slug !== "terms" && slug !== "privacy") {
    throw createError({
      statusCode: 400,
      statusMessage: "無效頁面",
    });
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("site_pages")
    .select("slug, eyebrow, title, updated_label, sections")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入頁面內容",
    });
  }

  return { page: data };
});
