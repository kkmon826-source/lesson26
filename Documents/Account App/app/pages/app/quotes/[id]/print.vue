<script setup lang="ts">
definePageMeta({ middleware: "company", layout: false });
const route = useRoute();
const { data } = await useAsyncData(`quote-print-${route.params.id}`, () => useRequestFetch()(`/api/quotes/${route.params.id}`));
const shareText = computed(() => data.value ? `報價單 ${data.value.quote.number}，總額 ${formatHkd(data.value.quote.total)}` : "");
</script>

<template>
  <main v-if="data" class="doc-sheet">
    <div class="mb-6 flex flex-wrap gap-3 print:hidden">
      <button class="btn btn-primary" type="button" @click="window.print()">列印或儲存 PDF</button>
      <a class="btn btn-ghost" :href="`https://wa.me/?text=${encodeURIComponent(shareText)}`" target="_blank">用 WhatsApp 傳送</a>
    </div>
    <p class="text-sm tracking-[0.2em] text-primary">QUOTATION</p>
    <h1 class="mt-2 font-serif text-4xl">報價單 {{ data.quote.number }}</h1>
    <p class="mt-4">{{ data.company.name }}</p>
    <p>客戶：{{ data.quote.contact?.name }}</p>
    <p>日期：{{ data.quote.issue_date }}<span v-if="data.quote.valid_until"> · 有效至 {{ data.quote.valid_until }}</span></p>
    <table class="mt-8 w-full">
      <thead><tr><th class="text-left">項目</th><th>數量</th><th>單價</th><th>金額</th></tr></thead>
      <tbody>
        <tr v-for="line in data.lines" :key="line.id">
          <td>{{ line.description }}</td>
          <td class="text-center">{{ line.quantity }}</td>
          <td class="text-right">{{ formatHkd(line.unit_price) }}</td>
          <td class="text-right">{{ formatHkd(line.amount) }}</td>
        </tr>
      </tbody>
    </table>
    <p class="mt-8 text-right text-2xl font-semibold">總額 {{ formatHkd(data.quote.total) }}</p>
    <p v-if="data.quote.notes" class="mt-6">{{ data.quote.notes }}</p>
  </main>
</template>
