<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: contacts } = await useAsyncData("bill-contacts", () => useRequestFetch()("/api/contacts"));
const { data: accounts } = await useAsyncData("bill-accounts", () => useRequestFetch()("/api/accounts"));
const { data, refresh } = await useAsyncData("bills", () => useRequestFetch()("/api/bills"));
const expenseAccounts = computed(() => (accounts.value?.accounts ?? []).filter((item: any) => item.type === "expense"));
const payments = computed(() => (accounts.value?.accounts ?? []).filter((item: any) => item.subtype === "bank" || item.subtype === "cash"));
const form = reactive({
  contactId: "",
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date().toISOString().slice(0, 10),
  notes: "",
  lines: [{ description: "", quantity: 1, unitPrice: 0, accountId: "" }],
});
const pay = reactive({ id: "", date: new Date().toISOString().slice(0, 10), amount: 0, paymentAccountId: "" });
const notice = ref("");

watch(expenseAccounts, (value) => {
  if (value[0] && !form.lines[0].accountId) form.lines[0].accountId = value[0].id;
}, { immediate: true });
watch(payments, (value) => {
  if (value[0] && !pay.paymentAccountId) pay.paymentAccountId = value[0].id;
}, { immediate: true });

async function save() {
  notice.value = "";
  try {
    await $fetch("/api/bills", { method: "POST", body: form });
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "無法儲存賬單";
  }
}
async function openBill(id: string) {
  await $fetch(`/api/bills/${id}/open`, { method: "POST" });
  await refresh();
}
async function payBill() {
  await $fetch(`/api/bills/${pay.id}/pay`, { method: "POST", body: pay });
  await refresh();
}
</script>

<template>
  <div>
    <p class="page-kicker">要俾嘅單</p>
    <h1 class="mt-2 font-serif text-4xl">應付賬單</h1>
    <form class="card mt-6 grid gap-4 p-5 pl-6" @submit.prevent="save">
      <label>供應商
        <select v-model="form.contactId" class="field mt-1" required>
          <option value="">請選擇</option>
          <option v-for="item in contacts?.contacts ?? []" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <div class="grid gap-4 md:grid-cols-2">
        <label>賬單日期<input v-model="form.issueDate" class="field mt-1" type="date"></label>
        <label>到期日<input v-model="form.dueDate" class="field mt-1" type="date"></label>
      </div>
      <div class="grid gap-3 md:grid-cols-4">
        <input v-model="form.lines[0].description" class="field" placeholder="項目">
        <input v-model.number="form.lines[0].quantity" class="field" type="number" min="0.01" step="0.01">
        <input v-model.number="form.lines[0].unitPrice" class="field" type="number" min="0" step="0.01">
        <select v-model="form.lines[0].accountId" class="field">
          <option v-for="item in expenseAccounts" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </div>
      <button class="btn btn-primary">儲存草稿</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
    <div class="card table-wrap mt-4">
      <table class="data">
        <thead><tr><th>編號</th><th>供應商</th><th>未付</th><th>狀態</th><th></th></tr></thead>
        <tbody>
          <tr v-for="item in data?.bills ?? []" :key="item.id">
            <td>{{ item.number }}</td>
            <td>{{ item.contact?.name }}</td>
            <td>{{ formatHkd(item.outstanding) }}</td>
            <td>{{ item.status }}</td>
            <td class="flex flex-wrap gap-2">
              <button v-if="item.status === 'draft'" class="btn btn-ghost" type="button" @click="openBill(item.id)">確認應付</button>
              <button v-if="['open', 'partial'].includes(item.status)" class="btn btn-ghost" type="button" @click="pay.id = item.id; pay.amount = item.outstanding">準備付款</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <form v-if="pay.id" class="card mt-4 grid gap-4 p-5 pl-6 md:grid-cols-4" @submit.prevent="payBill">
      <label>付款日期<input v-model="pay.date" class="field mt-1" type="date"></label>
      <label>金額<input v-model.number="pay.amount" class="field mt-1" type="number" min="0.01" step="0.01"></label>
      <label>付款戶口
        <select v-model="pay.paymentAccountId" class="field mt-1">
          <option v-for="item in payments" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <button class="btn btn-primary self-end">記錄付款</button>
    </form>
  </div>
</template>
