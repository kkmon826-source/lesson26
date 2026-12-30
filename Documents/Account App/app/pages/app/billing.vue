<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });

type Billing = {
  status: "trialing" | "active" | "canceled" | "expired";
  plan: "monthly" | "yearly" | null;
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

const { role } = await useAuth();
const { data, refresh } = await useAsyncData("billing", () =>
  useRequestFetch()<{ billing: Billing; role: string }>("/api/billing"),
);
const { data: pricingData } = await useFetch<{
  section: { intro: string; cancel_note: string };
}>("/api/pricing");
const billing = computed(() => data.value?.billing);
const pricing = computed(() => pricingData.value?.section);
const notice = ref("");
const busy = ref(false);
const isOwner = computed(() => (data.value?.role || role.value) === "owner");

function formatDay(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("zh-HK");
}

function statusLabel(status?: Billing["status"]) {
  if (status === "trialing") return "免費試用中";
  if (status === "active") return "已訂閱";
  if (status === "canceled") return "已取消，用到本期完結";
  return "試用或訂閱已完結";
}

async function subscribe(plan: "monthly" | "yearly") {
  notice.value = "";
  busy.value = true;
  try {
    await $fetch("/api/billing/subscribe", { method: "POST", body: { plan } });
    await refresh();
    notice.value = plan === "yearly" ? "已開始年費訂閱。" : "已開始月費訂閱。";
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能開始訂閱";
  } finally {
    busy.value = false;
  }
}

async function cancel() {
  notice.value = "";
  busy.value = true;
  try {
    await $fetch("/api/billing/cancel", { method: "POST" });
    await refresh();
    notice.value = "已取消。已開始嘅試用或付費時段完結前，仍然可以用。";
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能取消訂閱";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div v-if="billing">
    <p class="page-kicker">收費</p>
    <h1 class="mt-2 font-serif text-4xl">訂閱</h1>
    <p class="mt-3 text-muted-foreground">{{ pricing?.intro }}</p>

    <section class="card mt-6 p-5 pl-6">
      <p class="text-sm text-muted-foreground">而家狀態</p>
      <p class="mt-2 font-serif text-3xl">{{ statusLabel(billing.status) }}</p>
      <p v-if="billing.status === 'trialing'" class="mt-3 text-sm text-muted-foreground">
        試用仲有 {{ billing.trialDaysLeft }} 日，到 {{ formatDay(billing.trialEndsAt) }}。
        <span v-if="billing.cancelAtPeriodEnd">你已取消，試用完就唔會繼續。</span>
      </p>
      <p v-else-if="billing.currentPeriodEnd" class="mt-3 text-sm text-muted-foreground">
        {{ billing.plan === "yearly" ? "年費" : "月費" }}
        <span v-if="billing.amountHkd"> HKD {{ billing.amountHkd }}</span>
        · 用到 {{ formatDay(billing.currentPeriodEnd) }}
      </p>
      <p v-if="!billing.access" class="mt-3 text-danger">試用已完結，請揀月費或者年費先可以繼續記帳。</p>
    </section>

    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <article class="card p-5 pl-6">
        <p class="page-kicker">月費</p>
        <p class="mt-3 font-serif text-3xl">HKD {{ billing.monthlyPriceHkd }}</p>
        <p class="mt-2 text-sm text-muted-foreground">每個月續用，隨時取消。</p>
        <button class="btn btn-primary mt-5" type="button" :disabled="busy || !isOwner" @click="subscribe('monthly')">
          訂閱月費
        </button>
      </article>
      <article class="card p-5 pl-6">
        <p class="page-kicker">年費</p>
        <p class="mt-3 font-serif text-3xl">HKD {{ billing.yearlyPriceHkd }}</p>
        <p class="mt-2 text-sm text-muted-foreground">一次過用一年，隨時取消。</p>
        <button class="btn btn-primary mt-5" type="button" :disabled="busy || !isOwner" @click="subscribe('yearly')">
          訂閱年費
        </button>
      </article>
    </div>

    <section class="card mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">取消訂閱</h2>
      <p class="mt-2 text-sm text-muted-foreground">
        {{ pricing?.cancel_note }}
      </p>
      <button
        class="btn btn-ghost mt-4"
        type="button"
        :disabled="busy || !isOwner || billing.cancelAtPeriodEnd || (!billing.access && billing.status === 'expired')"
        @click="cancel"
      >
        {{ billing.cancelAtPeriodEnd ? "已取消" : "取消訂閱" }}
      </button>
      <p v-if="!isOwner" class="mt-3 text-sm text-muted-foreground">只有公司擁有人可以改訂閱。</p>
    </section>

    <p v-if="notice" class="mt-4">{{ notice }}</p>
    <NuxtLink v-if="billing.access" to="/app" class="btn btn-ghost mt-6">返回今日</NuxtLink>
  </div>
</template>
