<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const month = ref(new Date().toISOString().slice(0, 7));
const kind = ref("");
const { data: accountData } = await useAsyncData("accounts", () => useRequestFetch()("/api/accounts"));
const { data, refresh } = await useAsyncData("transactions", () =>
  useRequestFetch()("/api/transactions", { query: { month: month.value, kind: kind.value } }),
);

const accounts = computed(() => accountData.value?.accounts ?? []);
const categories = computed(() =>
  accounts.value.filter((item: any) => (form.kind === "income" ? item.type === "income" : item.type === "expense")),
);
const payments = computed(() => accounts.value.filter((item: any) => item.subtype === "bank" || item.subtype === "cash"));

const form = reactive({
  kind: "expense",
  date: new Date().toISOString().slice(0, 10),
  amount: 0,
  categoryAccountId: "",
  paymentAccountId: "",
  memo: "",
});
const notice = ref("");
const receiptFile = ref<File | null>(null);

watch([month, kind], () => refresh());
watch(payments, (value) => {
  if (!form.paymentAccountId && value[0]) form.paymentAccountId = value[0].id;
}, { immediate: true });
watch(categories, (value) => {
  if (value[0]) form.categoryAccountId = value[0].id;
}, { immediate: true });

async function save() {
  notice.value = "";
  try {
    const created = await $fetch<{ id: string }>("/api/transactions", { method: "POST", body: form });
    if (receiptFile.value) {
      const payload = new FormData();
      payload.append("file", receiptFile.value);
      await $fetch(`/api/transactions/${created.id}/receipt`, { method: "POST", body: payload });
    }
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "儲存失敗";
  }
}

async function voidTxn(id: string) {
  const reason = prompt("作廢原因") || "用家作廢";
  await $fetch(`/api/transactions/${id}/void`, { method: "POST", body: { reason } });
  await refresh();
}
</script>

<template>
  <div>
    <p class="page-kicker">帳簿</p>
    <h1 class="mt-2 font-serif text-4xl">收支</h1>
    <p class="mt-3 text-muted-foreground">有單據就用「影相入帳」。呢度適合手動補一筆。</p>
    <form class="card mt-6 grid gap-4 p-5 pl-6 md:grid-cols-3" @submit.prevent="save">
      <label>類型
        <select v-model="form.kind" class="field mt-1">
          <option value="income">收入</option>
          <option value="expense">支出</option>
        </select>
      </label>
      <label>日期<input v-model="form.date" class="field mt-1" type="date" required></label>
      <label>金額<input v-model.number="form.amount" class="field mt-1" type="number" min="0.01" step="0.01" required></label>
      <label>類別
        <select v-model="form.categoryAccountId" class="field mt-1">
          <option v-for="item in categories" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <label>銀行或現金
        <select v-model="form.paymentAccountId" class="field mt-1">
          <option v-for="item in payments" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <label>備註<input v-model="form.memo" class="field mt-1"></label>
      <label class="md:col-span-2">收據<input class="field mt-1" type="file" @change="receiptFile = ($event.target as HTMLInputElement).files?.[0] ?? null"></label>
      <button class="btn btn-primary self-end">記一筆</button>
      <p v-if="notice" class="text-danger md:col-span-3">{{ notice }}</p>
    </form>

    <div class="mt-6 flex flex-wrap gap-3">
      <input v-model="month" class="field max-w-48" type="month">
      <select v-model="kind" class="field max-w-40">
        <option value="">全部</option>
        <option value="income">收入</option>
        <option value="expense">支出</option>
      </select>
    </div>

    <div class="card table-wrap mt-4">
      <table class="data">
        <thead><tr><th>日期</th><th>類型</th><th>類別</th><th>金額</th><th>備註</th><th></th></tr></thead>
        <tbody>
          <tr v-for="item in data?.transactions ?? []" :key="item.id">
            <td>{{ item.txn_date }}</td>
            <td>{{ item.kind === "income" ? "收入" : "支出" }}</td>
            <td>{{ item.category?.name }}</td>
            <td>{{ formatHkd(item.amount) }}</td>
            <td>{{ item.status === "void" ? `已作廢：${item.void_reason || ""}` : item.memo }}</td>
            <td><button v-if="item.status !== 'void'" class="btn btn-ghost" type="button" @click="voidTxn(item.id)">作廢</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
