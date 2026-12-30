<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const route = useRoute();
const { data } = await useAsyncData(`quote-${route.params.id}`, () => useRequestFetch()(`/api/quotes/${route.params.id}`));
const notice = ref("");

async function convert() {
  notice.value = "";
  try {
    const result = await $fetch<{ invoiceId: string }>(`/api/quotes/${route.params.id}/convert`, { method: "POST" });
    await navigateTo(`/app/invoices/${result.invoiceId}`);
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能轉做發票";
  }
}
</script>

<template>
  <div v-if="data">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="page-kicker">報價單</p>
        <h1 class="mt-2 font-serif text-4xl">{{ data.quote.number }}</h1>
      </div>
      <div class="flex flex-wrap gap-3">
        <NuxtLink :to="`/app/quotes/${data.quote.id}/print`" class="btn btn-ghost" target="_blank">下載／列印 PDF</NuxtLink>
        <button v-if="!data.quote.invoice_id" class="btn btn-primary" type="button" @click="convert">轉做發票</button>
        <NuxtLink v-else :to="`/app/invoices/${data.quote.invoice_id}`" class="btn btn-primary">睇發票</NuxtLink>
      </div>
    </div>
    <p class="mt-2">{{ data.quote.contact?.name }}</p>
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
    <p class="mt-4 text-xl font-semibold">總額 {{ formatHkd(data.quote.total) }}</p>
    <p v-if="notice" class="mt-3 text-danger">{{ notice }}</p>
  </div>
</template>
