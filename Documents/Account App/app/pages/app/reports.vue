<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const type = ref("pnl");
const from = ref(new Date().toISOString().slice(0, 8) + "01");
const to = ref(new Date().toISOString().slice(0, 10));
const asOf = ref(new Date().toISOString().slice(0, 10));
const ledger = ref<any>(null);

const { data, refresh } = await useAsyncData("reports", () =>
  useRequestFetch()("/api/reports", { query: { type: type.value, from: from.value, to: to.value, asOf: asOf.value } }),
);
watch([type, from, to, asOf], () => refresh());

async function openLedger(accountId: string) {
  ledger.value = await $fetch("/api/reports/ledger", { query: { accountId } });
}

function exportCsv() {
  window.location.href = `/api/reports/export?type=${type.value}&from=${from.value}&to=${to.value}&asOf=${asOf.value}`;
}
</script>

<template>
  <div>
    <p class="page-kicker">報表</p>
    <h1 class="mt-2 font-serif text-4xl">財務報表</h1>
    <div class="mt-4 flex flex-wrap gap-3">
      <select v-model="type" class="field max-w-48">
        <option value="pnl">損益表</option>
        <option value="balance">資產負債表</option>
        <option value="trial">試算表</option>
      </select>
      <input v-if="type === 'pnl'" v-model="from" class="field max-w-44" type="date">
      <input v-if="type === 'pnl'" v-model="to" class="field max-w-44" type="date">
      <input v-else v-model="asOf" class="field max-w-44" type="date">
      <button class="btn btn-ghost" type="button" @click="exportCsv">匯出 CSV</button>
      <button class="btn btn-ghost" type="button" onclick="window.print()">列印</button>
    </div>

    <section v-if="type === 'pnl' && data?.report" class="card mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">損益表 {{ data.report.from }} 至 {{ data.report.to }}</h2>
      <h3 class="mt-4 font-semibold">收入</h3>
      <button v-for="row in data.report.income" :key="row.id" class="flex w-full justify-between py-1" type="button" @click="openLedger(row.id)">
        <span>{{ row.name }}</span><span>{{ formatHkd(row.amount) }}</span>
      </button>
      <p class="mt-2 font-semibold">收入總額 {{ formatHkd(data.report.incomeTotal) }}</p>
      <h3 class="mt-4 font-semibold">支出</h3>
      <button v-for="row in data.report.expenses" :key="row.id" class="flex w-full justify-between py-1" type="button" @click="openLedger(row.id)">
        <span>{{ row.name }}</span><span>{{ formatHkd(row.amount) }}</span>
      </button>
      <p class="mt-2 font-semibold">支出總額 {{ formatHkd(data.report.expenseTotal) }}</p>
      <p class="mt-4 text-2xl font-semibold">盈利 {{ formatHkd(data.report.profit) }}</p>
    </section>

    <section v-if="type === 'balance' && data?.report" class="card mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">資產負債表 {{ data.report.asOf }}</h2>
      <h3 class="mt-4 font-semibold">資產</h3>
      <button v-for="row in data.report.assets" :key="row.id" class="flex w-full justify-between py-1" type="button" @click="openLedger(row.id)">
        <span>{{ row.name }}</span><span>{{ formatHkd(row.amount) }}</span>
      </button>
      <p class="font-semibold">資產總額 {{ formatHkd(data.report.assetTotal) }}</p>
      <h3 class="mt-4 font-semibold">負債</h3>
      <button v-for="row in data.report.liabilities" :key="row.id" class="flex w-full justify-between py-1" type="button" @click="openLedger(row.id)">
        <span>{{ row.name }}</span><span>{{ formatHkd(row.amount) }}</span>
      </button>
      <h3 class="mt-4 font-semibold">權益</h3>
      <button v-for="row in data.report.equity" :key="row.id" class="flex w-full justify-between py-1" type="button" @click="openLedger(row.id)">
        <span>{{ row.name }}</span><span>{{ formatHkd(row.amount) }}</span>
      </button>
      <p class="flex justify-between py-1"><span>本期盈利</span><span>{{ formatHkd(data.report.currentEarnings) }}</span></p>
      <p class="mt-3 font-semibold">負債及權益 {{ formatHkd(data.report.liabilityTotal + data.report.equityTotal) }}</p>
      <p class="mt-2">{{ data.report.balanced ? "資產等於負債加權益" : "報表未平衡，請檢查分錄" }}</p>
    </section>

    <section v-if="type === 'trial' && data?.report" class="card table-wrap mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">試算表 {{ data.report.asOf }}</h2>
      <table class="data mt-3">
        <thead><tr><th>科目</th><th>名稱</th><th>借方</th><th>貸方</th></tr></thead>
        <tbody>
          <tr v-for="row in data.report.rows.filter((item: any) => item.debit || item.credit)" :key="row.id">
            <td>{{ row.code }}</td>
            <td><button type="button" @click="openLedger(row.id)">{{ row.name }}</button></td>
            <td>{{ formatHkd(row.debit) }}</td>
            <td>{{ formatHkd(row.credit) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="mt-3">借方 {{ formatHkd(data.report.debit) }} · 貸方 {{ formatHkd(data.report.credit) }} · {{ data.report.balanced ? "平衡" : "不平衡" }}</p>
    </section>

    <section v-if="ledger" class="card table-wrap mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">分錄明細</h2>
      <table class="data mt-3">
        <thead><tr><th>日期</th><th>摘要</th><th>借方</th><th>貸方</th></tr></thead>
        <tbody>
          <tr v-for="line in ledger.lines" :key="line.id">
            <td>{{ line.entry?.entry_date }}</td>
            <td>{{ line.entry?.memo }}</td>
            <td>{{ formatHkd(line.debit) }}</td>
            <td>{{ formatHkd(line.credit) }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>
