export default defineEventHandler(async () => {
  const admin = createAdminSupabaseClient();
  const { data: section, error: sectionError } = await admin
    .from("pain_section")
    .select("eyebrow, title, intro, cta_title, cta_body")
    .eq("owner_email", "acct.b.20261226155602@example.com")
    .maybeSingle();
  const { data: points, error: pointsError } = await admin
    .from("pain_points")
    .select("id, mark, title, body, sort_order")
    .eq("is_published", true)
    .order("sort_order");

  if (sectionError || pointsError || !section) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入首頁痛點",
    });
  }

  return {
    section,
    points: points ?? [],
  };
});
