<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data, refresh } = await useAsyncData("dashboard", () => useRequestFetch()("/api/dashboard"));
await refresh();

const maxAmount = computed(() => Math.max(data.value?.month.income ?? 0, data.value?.month.expense ?? 0, 1));
function barWidth(value: number) {
  return `${Math.max(8, Math.round((value / maxAmount.value) * 100))}%`;
}
</script>

<template>
  <div v-if="data">
    <p class="text-sm font-semibold tracking-[0.18em] text-primary">今日</p>
    <h1 class="mt-2 font-serif text-4xl">{{ data.company.name }}</h1>
    <p class="mt-2 text-muted-foreground">唔使識會計。睇呢三個數字就得：收入、支出、利潤。</p>

    <div class="mt-6 flex flex-wrap gap-3">
      <NuxtLink to="/app/snap" class="btn btn-primary">影相入帳</NuxtLink>
      <NuxtLink to="/app/assistant" class="btn btn-ghost">問數</NuxtLink>
      <NuxtLink to="/app/quotes/new" class="btn btn-ghost">開報價單</NuxtLink>
      <NuxtLink to="/app/invoices/new" class="btn btn-ghost">開發票</NuxtLink>
    </div>

    <div class="mt-6 grid gap-4 md:grid-cols-3">
      <div class="card p-5">
        <p class="text-sm text-muted-foreground">今個月收入</p>
        <p class="mt-2 text-3xl font-semibold text-income">{{ formatHkd(data.month.income) }}</p>
      </div>
      <div class="card p-5">
        <p class="text-sm text-muted-foreground">今個月支出</p>
        <p class="mt-2 text-3xl font-semibold text-expense">{{ formatHkd(data.month.expense) }}</p>
      </div>
      <div class="card p-5">
        <p class="text-sm text-muted-foreground">今個月利潤</p>
        <p class="mt-2 text-3xl font-semibold" :class="data.month.profit >= 0 ? 'text-income' : 'text-expense'">{{ formatHkd(data.month.profit) }}</p>
      </div>
    </div>

    <section class="card mt-6 p-5">
      <h2 class="text-xl font-semibold">今個月對比</h2>
      <div class="mt-4 grid gap-4">
        <div>
          <div class="mb-1 flex justify-between text-sm"><span>收入</span><span>{{ formatHkd(data.month.income) }}</span></div>
          <div class="h-3 rounded-full bg-muted"><div class="h-3 rounded-full bg-income" :style="{ width: barWidth(data.month.income) }" /></div>
        </div>
        <div>
          <div class="mb-1 flex justify-between text-sm"><span>支出</span><span>{{ formatHkd(data.month.expense) }}</span></div>
          <div class="h-3 rounded-full bg-muted"><div class="h-3 rounded-full bg-expense" :style="{ width: barWidth(data.month.expense) }" /></div>
        </div>
      </div>
      <p class="mt-4 text-sm text-muted-foreground">銀行同現金而家有 {{ formatHkd(data.bankBalance) }}</p>
    </section>

    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <section class="card p-5">
        <h2 class="text-xl font-semibold">未收錢</h2>
        <ul class="mt-3 grid gap-2">
          <li v-for="invoice in data.unpaid" :key="invoice.id">
            {{ invoice.contactName }} 未俾 {{ formatHkd(invoice.outstanding) }}
            <span v-if="invoice.overdue" class="text-danger">已逾期</span>
          </li>
          <li v-if="!data.unpaid.length" class="text-muted-foreground">暫時冇人未俾錢。</li>
        </ul>
      </section>
      <section class="card p-5">
        <h2 class="text-xl font-semibold">就快到期</h2>
        <ul class="mt-3 grid gap-2">
          <li v-for="item in data.reminders" :key="item.id">{{ item.override_due_date || item.due_date }} · {{ item.title }}</li>
          <li v-if="!data.reminders.length" class="text-muted-foreground">暫時未有提醒。</li>
        </ul>
      </section>
    </div>
  </div>
</template>
