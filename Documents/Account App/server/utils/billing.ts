export const TRIAL_DAYS = 14;
export const MONTHLY_PRICE_HKD = 69;
export const YEARLY_PRICE_HKD = 690;
const OWNER_EMAIL = "acct.b.20261226155602@example.com";

export async function getPricingCatalog() {
  const admin = createAdminSupabaseClient();
  const { data: section } = await admin
    .from("pricing_section")
    .select("trial_days, intro, cancel_note")
    .eq("owner_email", OWNER_EMAIL)
    .maybeSingle();
  const { data: plans } = await admin
    .from("pricing_plans")
    .select("plan_key, price_hkd")
    .eq("owner_email", OWNER_EMAIL)
    .eq("is_published", true);

  const monthly = Number(plans?.find((item) => item.plan_key === "monthly")?.price_hkd ?? MONTHLY_PRICE_HKD);
  const yearly = Number(plans?.find((item) => item.plan_key === "yearly")?.price_hkd ?? YEARLY_PRICE_HKD);
  const trialDays = Number(section?.trial_days ?? TRIAL_DAYS);

  return {
    trialDays,
    monthlyPriceHkd: monthly,
    yearlyPriceHkd: yearly,
    intro: section?.intro ?? "",
    cancelNote: section?.cancel_note ?? "",
  };
}

export type BillingPlan = "monthly" | "yearly";
export type BillingStatus = "trialing" | "active" | "canceled" | "expired";

export type SubscriptionRecord = {
  company_id: string;
  status: BillingStatus;
  plan: BillingPlan | null;
  trial_started_at: string;
  trial_ends_at: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  amount_hkd: number | null;
};

export type BillingSummary = {
  status: BillingStatus;
  plan: BillingPlan | null;
  access: boolean;
  trialEndsAt: string;
  trialDaysLeft: number;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  amountHkd: number | null;
  monthlyPriceHkd: number;
  yearlyPriceHkd: number;
  trialDays: number;
};

function addPeriod(from: Date, plan: BillingPlan) {
  const next = new Date(from);
  if (plan === "yearly") next.setFullYear(next.getFullYear() + 1);
  else next.setMonth(next.getMonth() + 1);
  return next;
}

function daysLeft(until: string) {
  const ms = new Date(until).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

async function withCatalogPrices(summary: BillingSummary): Promise<BillingSummary> {
  const catalog = await getPricingCatalog();
  return {
    ...summary,
    monthlyPriceHkd: catalog.monthlyPriceHkd,
    yearlyPriceHkd: catalog.yearlyPriceHkd,
    trialDays: catalog.trialDays,
  };
}

export function summarizeSubscription(row: SubscriptionRecord): BillingSummary {
  const now = Date.now();
  const trialActive = row.status === "trialing" && new Date(row.trial_ends_at).getTime() > now;
  const paidUntil = row.current_period_end ? new Date(row.current_period_end).getTime() : 0;
  const paidActive = (row.status === "active" || row.status === "canceled") && paidUntil > now;
  const access = trialActive || paidActive;
  const status: BillingStatus = trialActive
    ? "trialing"
    : paidActive
      ? row.cancel_at_period_end || row.status === "canceled"
        ? "canceled"
        : "active"
      : "expired";

  return {
    status,
    plan: row.plan,
    access,
    trialEndsAt: row.trial_ends_at,
    trialDaysLeft: daysLeft(row.trial_ends_at),
    currentPeriodEnd: row.current_period_end,
    cancelAtPeriodEnd: row.cancel_at_period_end,
    amountHkd: row.amount_hkd,
    monthlyPriceHkd: MONTHLY_PRICE_HKD,
    yearlyPriceHkd: YEARLY_PRICE_HKD,
    trialDays: TRIAL_DAYS,
  };
}

export async function ensureCompanyTrial(companyId: string) {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("company_subscriptions")
    .select("*")
    .eq("company_id", companyId)
    .maybeSingle();

  if (data) return data as SubscriptionRecord;

  const catalog = await getPricingCatalog();
  const trialEnds = new Date();
  trialEnds.setDate(trialEnds.getDate() + catalog.trialDays);
  const { data: created, error } = await admin
    .from("company_subscriptions")
    .insert({
      company_id: companyId,
      status: "trialing",
      trial_started_at: new Date().toISOString(),
      trial_ends_at: trialEnds.toISOString(),
    })
    .select("*")
    .single();

  if (error || !created) {
    throw createError({ statusCode: 500, statusMessage: "無法開始免費試用" });
  }

  return created as SubscriptionRecord;
}

export async function getBillingSummary(companyId: string) {
  const row = await ensureCompanyTrial(companyId);
  const summary = summarizeSubscription(row);

  if (!summary.access && row.status !== "expired") {
    const admin = createAdminSupabaseClient();
    await admin
      .from("company_subscriptions")
      .update({ status: "expired", updated_at: new Date().toISOString() })
      .eq("company_id", companyId);
  }

  return withCatalogPrices(summary);
}

export async function assertCompanyAccess(companyId: string) {
  const summary = await getBillingSummary(companyId);
  if (!summary.access) {
    throw createError({
      statusCode: 402,
      statusMessage: "試用已完結，請先訂閱先可以繼續用",
    });
  }
  return summary;
}

export async function startSubscription(companyId: string, actorId: string, plan: BillingPlan) {
  const admin = createAdminSupabaseClient();
  await ensureCompanyTrial(companyId);
  const now = new Date();
  const catalog = await getPricingCatalog();
  const amount = plan === "yearly" ? catalog.yearlyPriceHkd : catalog.monthlyPriceHkd;
  const periodEnd = addPeriod(now, plan);

  const { data, error } = await admin
    .from("company_subscriptions")
    .update({
      status: "active",
      plan,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      cancel_at_period_end: false,
      canceled_at: null,
      amount_hkd: amount,
      updated_at: now.toISOString(),
    })
    .eq("company_id", companyId)
    .select("*")
    .single();

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: "未能開始訂閱" });
  }

  await admin.from("subscription_events").insert({
    company_id: companyId,
    actor_id: actorId,
    event_type: "subscribed",
    plan,
    amount_hkd: amount,
    note: plan === "yearly" ? "年費訂閱" : "月費訂閱",
  });

  return withCatalogPrices(summarizeSubscription(data as SubscriptionRecord));
}

export async function cancelSubscription(companyId: string, actorId: string) {
  const admin = createAdminSupabaseClient();
  const row = await ensureCompanyTrial(companyId);
  const summary = summarizeSubscription(row);
  const now = new Date().toISOString();

  if (summary.status === "trialing") {
    const { data, error } = await admin
      .from("company_subscriptions")
      .update({
        cancel_at_period_end: true,
        canceled_at: now,
        updated_at: now,
      })
      .eq("company_id", companyId)
      .select("*")
      .single();

    if (error || !data) {
      throw createError({ statusCode: 500, statusMessage: "未能取消試用" });
    }

    await admin.from("subscription_events").insert({
      company_id: companyId,
      actor_id: actorId,
      event_type: "trial_canceled",
      note: "試用期間取消，試用完結後唔會自動收費",
    });

    return withCatalogPrices(summarizeSubscription(data as SubscriptionRecord));
  }

  if (!summary.access || !row.plan) {
    throw createError({ statusCode: 409, statusMessage: "而家未有可以取消嘅訂閱" });
  }

  const { data, error } = await admin
    .from("company_subscriptions")
    .update({
      status: "canceled",
      cancel_at_period_end: true,
      canceled_at: now,
      updated_at: now,
    })
    .eq("company_id", companyId)
    .select("*")
    .single();

  if (error || !data) {
    throw createError({ statusCode: 500, statusMessage: "未能取消訂閱" });
  }

  await admin.from("subscription_events").insert({
    company_id: companyId,
    actor_id: actorId,
    event_type: "canceled",
    plan: row.plan,
    amount_hkd: row.amount_hkd,
    note: "隨時取消，已付時段完結前仍可使用",
  });

  return withCatalogPrices(summarizeSubscription(data as SubscriptionRecord));
}
