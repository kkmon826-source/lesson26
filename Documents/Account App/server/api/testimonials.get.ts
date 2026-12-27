export default defineEventHandler(async () => {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("testimonials")
    .select("id, author_name, author_org, content, rating, sort_order")
    .eq("is_published", true)
    .order("sort_order");

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入用戶好評",
    });
  }

  return { testimonials: data ?? [] };
});
