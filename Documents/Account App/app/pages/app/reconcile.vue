<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const year = ref(new Date().getFullYear());
const month = ref(new Date().getMonth() + 1);
const bankAccountId = ref("");
const statementBalance = ref(0);
const line = reactive({ date: new Date().toISOString().slice(0, 10), description: "", amount: 0 });
const unlockReason = ref("");
const notice = ref("");

const { data, refresh } = await useAsyncData("reconcile", () =>
  useRequestFetch()("/api/reconcile", {
    query: { year: year.value, month: month.value, bankAccountId: bankAccountId.value },
  }),
);

watch(data, (value) => {
  if (value?.bank?.id && !bankAccountId.value) bankAccountId.value = value.bank.id;
  if (value?.summary) statementBalance.value = value.summary.statementBalance;
}, { immediate: true });
watch([year, month, bankAccountId], () => refresh());

async function importCsv(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  notice.value = "";
  try {
    const text = await file.text();
    const rows = text.split(/\r?\n/).map((row) => row.trim()).filter(Boolean);
    for (const row of rows) {
      const [date, description, amount] = row.split(",").map((part) => part.trim());
      if (!date || date === "日期" || date.toLowerCase() === "date") continue;
      await $fetch("/api/reconcile/lines", {
        method: "POST",
        body: {
          date,
          description,
          amount: Number(amount),
          bankAccountId: bankAccountId.value,
          year: year.value,
          month: month.value,
          statementBalance: statementBalance.value,
        },
      });
    }
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能讀取月結單";
  }
}

async function addLine() {
  notice.value = "";
  try {
    await $fetch("/api/reconcile/lines", {
      method: "POST",
      body: { ...line, bankAccountId: bankAccountId.value, year: year.value, month: month.value, statementBalance: statementBalance.value },
    });
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "無法加入月結單";
  }
}
async function autoMatch() {
  await $fetch("/api/reconcile/match", { method: "POST", body: { bankAccountId: bankAccountId.value, year: year.value, month: month.value } });
  await refresh();
}
async function bookFee(id: string) {
  await $fetch("/api/reconcile/book", { method: "POST", body: { statementLineId: id, kind: "fee" } });
  await refresh();
}
async function complete() {
  await $fetch("/api/reconcile/complete", {
    method: "POST",
    body: { bankAccountId: bankAccountId.value, year: year.value, month: month.value, statementBalance: statementBalance.value },
  });
  await refresh();
}
async function unlock() {
  await $fetch("/api/reconcile/unlock", { method: "POST", body: { year: year.value, month: month.value, reason: unlockReason.value } });
  await refresh();
}
</script>

<template>
  <div>
    <p class="page-kicker">對數</p>
    <h1 class="mt-2 font-serif text-4xl">銀行對數</h1>
    <p class="mt-3 text-muted-foreground">上載月結單 CSV，系統會幫你對返賬。格式：日期,說明,金額。收入正數，支出負數。</p>
    <div class="mt-4 flex flex-wrap gap-3">
      <input v-model.number="year" class="field max-w-28" type="number">
      <input v-model.number="month" class="field max-w-24" type="number" min="1" max="12">
      <select v-model="bankAccountId" class="field max-w-56">
        <option v-for="item in data?.banks ?? []" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
      <input v-model.number="statementBalance" class="field max-w-48" type="number" step="0.01" placeholder="月結單結餘">
    </div>

    <label class="card mt-4 block p-5 pl-6">
      上載月結單 CSV
      <input class="field mt-2" type="file" accept=".csv,text/csv" @change="importCsv">
    </label>

    <form class="card mt-4 grid gap-3 p-5 pl-6 md:grid-cols-4" @submit.prevent="addLine">
      <input v-model="line.date" class="field" type="date">
      <input v-model="line.description" class="field" placeholder="月結單說明">
      <input v-model.number="line.amount" class="field" type="number" step="0.01" placeholder="收入正數，支出負數">
      <button class="btn btn-primary">加入月結單項目</button>
    </form>

    <div v-if="data?.summary" class="card mt-4 grid gap-2 p-5 pl-6 md:grid-cols-2">
      <p>賬面結餘：{{ formatHkd(data.summary.bookBalance) }}</p>
      <p>月結單結餘：{{ formatHkd(data.summary.statementBalance) }}</p>
      <p>未達存入：{{ formatHkd(data.summary.outstandingIn) }}</p>
      <p>未達支出：{{ formatHkd(data.summary.outstandingOut) }}</p>
      <p>調整後賬面：{{ formatHkd(data.summary.adjusted) }}</p>
      <p>差額：{{ formatHkd(data.summary.difference) }}</p>
    </div>

    <div class="mt-4 flex flex-wrap gap-3">
      <button class="btn btn-ghost" type="button" @click="autoMatch">自動配對</button>
      <button class="btn btn-primary" type="button" @click="complete">完成月結並鎖定</button>
    </div>
    <div class="mt-3 flex flex-wrap gap-3">
      <input v-model="unlockReason" class="field max-w-md" placeholder="解鎖原因">
      <button class="btn btn-ghost" type="button" @click="unlock">擁有人解鎖本月</button>
    </div>
    <p v-if="notice" class="mt-3 text-danger">{{ notice }}</p>

    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <section class="card table-wrap p-4">
        <h2 class="mb-3 font-semibold">月結單</h2>
        <table class="data">
          <thead><tr><th>日期</th><th>說明</th><th>金額</th><th>狀態</th><th></th></tr></thead>
          <tbody>
            <tr v-for="item in data?.statementLines ?? []" :key="item.id">
              <td>{{ item.line_date }}</td>
              <td>{{ item.description }}</td>
              <td>{{ formatHkd(item.amount) }}</td>
              <td>{{ item.status }}</td>
              <td><button v-if="item.status !== 'matched'" class="btn btn-ghost" type="button" @click="bookFee(item.id)">補記入賬</button></td>
            </tr>
          </tbody>
        </table>
      </section>
      <section class="card table-wrap p-4">
        <h2 class="mb-3 font-semibold">賬簿銀行紀錄</h2>
        <table class="data">
          <thead><tr><th>日期</th><th>說明</th><th>金額</th><th>已配對</th></tr></thead>
          <tbody>
            <tr v-for="item in data?.bookLines ?? []" :key="item.id">
              <td>{{ item.date }}</td>
              <td>{{ item.memo }}</td>
              <td>{{ formatHkd(item.amount) }}</td>
              <td>{{ item.matched ? "是" : "未達賬" }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  </div>
</template>
