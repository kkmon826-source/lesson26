<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const route = useRoute();
const { data: accounts } = await useAsyncData("pay-accounts", () => useRequestFetch()("/api/accounts"));
const { data, refresh } = await useAsyncData(`invoice-${route.params.id}`, () => useRequestFetch()(`/api/invoices/${route.params.id}`));
const payments = computed(() => (accounts.value?.accounts ?? []).filter((item: any) => item.subtype === "bank" || item.subtype === "cash"));
const pay = reactive({ date: new Date().toISOString().slice(0, 10), amount: 0, paymentAccountId: "" });
const notice = ref("");

watch(payments, (value) => {
  if (value[0] && !pay.paymentAccountId) pay.paymentAccountId = value[0].id;
}, { immediate: true });

async function issue() {
  await $fetch(`/api/invoices/${route.params.id}/issue`, { method: "POST" });
  await refresh();
}
async function voidInvoice() {
  await $fetch(`/api/invoices/${route.params.id}/void`, { method: "POST" });
  await refresh();
}
async function collect() {
  notice.value = "";
  try {
    await $fetch(`/api/invoices/${route.params.id}/pay`, { method: "POST", body: pay });
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "收款失敗";
  }
}
</script>

<template>
  <div v-if="data">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="page-kicker">發票</p>
        <h1 class="mt-2 font-serif text-4xl">{{ data.invoice.number }}</h1>
      </div>
      <NuxtLink :to="`/app/invoices/${data.invoice.id}/print`" class="btn btn-ghost" target="_blank">下載／列印 PDF</NuxtLink>
    </div>
    <p class="mt-2">{{ data.invoice.contact?.name }} · {{ data.invoice.status === "draft" ? "草稿" : data.invoice.status === "sent" ? "未收" : data.invoice.status === "partial" ? "收咗一部分" : data.invoice.status === "paid" ? "已收清" : "已作廢" }}</p>
    <div class="card table-wrap mt-6">
      <table class="data">
        <thead><tr><th>項目</th><th>數量</th><th>單價</th><th>金額</th></tr></thead>
        <tbody>
          <tr v-for="line in data.lines" :key="line.id">
            <td>{{ line.description }}</td>
            <td>{{ line.quantity }}</td>
            <td>{{ formatHkd(line.unit_price) }}</td>
            <td>{{ formatHkd(line.amount) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="mt-4 text-xl font-semibold">總額 {{ formatHkd(data.invoice.total) }} · 已收 {{ formatHkd(data.invoice.amount_paid) }}</p>
    <div class="mt-4 flex flex-wrap gap-3">
      <button v-if="data.invoice.status === 'draft'" class="btn btn-primary" type="button" @click="issue">發出並入賬</button>
      <button v-if="data.invoice.status !== 'void' && data.invoice.status !== 'paid'" class="btn btn-ghost" type="button" @click="voidInvoice">作廢</button>
    </div>
    <form v-if="['sent', 'partial'].includes(data.invoice.status)" class="card mt-6 grid gap-4 p-5 pl-6 md:grid-cols-4" @submit.prevent="collect">
      <label>收款日期<input v-model="pay.date" class="field mt-1" type="date"></label>
      <label>金額<input v-model.number="pay.amount" class="field mt-1" type="number" min="0.01" step="0.01"></label>
      <label>入賬戶口
        <select v-model="pay.paymentAccountId" class="field mt-1">
          <option v-for="item in payments" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <button class="btn btn-primary self-end">記錄收款</button>
      <p v-if="notice" class="text-danger md:col-span-4">{{ notice }}</p>
    </form>
  </div>
</template>
