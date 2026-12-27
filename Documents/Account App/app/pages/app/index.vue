<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data, refresh } = await useAsyncData("dashboard", () => useRequestFetch()("/api/dashboard"));
await refresh();
</script>

<template>
  <div v-if="data">
    <p class="text-sm font-semibold tracking-[0.18em] text-primary">儀表板</p>
    <h1 class="mt-2 font-serif text-4xl">{{ data.company.name }}</h1>
    <p class="mt-2 text-muted-foreground">今個月收支、銀行結餘同即將到期事項。</p>
    <div class="mt-6 grid gap-4 md:grid-cols-4">
      <div class="card p-5"><p class="text-sm text-muted-foreground">今個月收入</p><p class="mt-2 text-2xl font-semibold">{{ formatHkd(data.month.income) }}</p></div>
      <div class="card p-5"><p class="text-sm text-muted-foreground">今個月支出</p><p class="mt-2 text-2xl font-semibold">{{ formatHkd(data.month.expense) }}</p></div>
      <div class="card p-5"><p class="text-sm text-muted-foreground">今個月盈利</p><p class="mt-2 text-2xl font-semibold">{{ formatHkd(data.month.profit) }}</p></div>
      <div class="card p-5"><p class="text-sm text-muted-foreground">銀行同現金</p><p class="mt-2 text-2xl font-semibold">{{ formatHkd(data.bankBalance) }}</p></div>
    </div>
    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <section class="card p-5">
        <h2 class="text-xl font-semibold">未收發票</h2>
        <ul class="mt-3 grid gap-2">
          <li v-for="invoice in data.unpaid" :key="invoice.id">
            {{ invoice.number }} · {{ formatHkd(invoice.outstanding) }}
            <span v-if="invoice.overdue" class="text-danger">逾期</span>
          </li>
          <li v-if="!data.unpaid.length" class="text-muted-foreground">暫時冇未收發票。</li>
        </ul>
      </section>
      <section class="card p-5">
        <h2 class="text-xl font-semibold">即將到期</h2>
        <ul class="mt-3 grid gap-2">
          <li v-for="item in data.reminders" :key="item.id">{{ item.override_due_date || item.due_date }} · {{ item.title }}</li>
          <li v-if="!data.reminders.length" class="text-muted-foreground">暫時未有提醒。</li>
        </ul>
      </section>
    </div>
  </div>
</template>
