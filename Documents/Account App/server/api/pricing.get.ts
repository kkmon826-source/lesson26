const OWNER_EMAIL = "acct.b.20261226155602@example.com";

export default defineEventHandler(async () => {
  const admin = createAdminSupabaseClient();
  const { data: section, error: sectionError } = await admin
    .from("pricing_section")
    .select("eyebrow, title, intro, cancel_note, trial_days")
    .eq("owner_email", OWNER_EMAIL)
    .maybeSingle();
  const { data: plans, error: plansError } = await admin
    .from("pricing_plans")
    .select("id, plan_key, name, price_label, price_hkd, period_label, features, cta_label, featured, sort_order")
    .eq("owner_email", OWNER_EMAIL)
    .eq("is_published", true)
    .order("sort_order");

  if (sectionError || plansError || !section) {
    throw createError({
      statusCode: 500,
      statusMessage: "未能載入收費資料",
    });
  }

  return {
    section,
    plans: plans ?? [],
  };
});
