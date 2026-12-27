<script setup lang="ts">
definePageMeta({ middleware: "company", layout: false });
const route = useRoute();
const { data } = await useAsyncData(`print-${route.params.id}`, () => useRequestFetch()(`/api/invoices/${route.params.id}`));
const shareText = computed(() => data.value ? `發票 ${data.value.invoice.number}，總額 ${formatHkd(data.value.invoice.total)}，到期 ${data.value.invoice.due_date}` : "");
</script>

<template>
  <main v-if="data" class="doc-sheet">
    <div class="mb-6 flex flex-wrap gap-3 print:hidden">
      <button class="btn btn-primary" type="button" @click="window.print()">列印或儲存 PDF</button>
      <a class="btn btn-ghost" :href="`https://wa.me/?text=${encodeURIComponent(shareText)}`" target="_blank">用 WhatsApp 傳送</a>
    </div>
    <p class="text-sm tracking-[0.2em] text-primary">INVOICE</p>
    <h1 class="mt-2 font-serif text-4xl">發票 {{ data.invoice.number }}</h1>
    <p class="mt-4">{{ data.company.name }}</p>
    <p>客戶：{{ data.invoice.contact?.name }}</p>
    <p>日期：{{ data.invoice.issue_date }} · 到期：{{ data.invoice.due_date }}</p>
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
    <p class="mt-8 text-right text-2xl font-semibold">總額 {{ formatHkd(data.invoice.total) }}</p>
    <p class="mt-8 text-sm">香港沒有增值稅，本文件屬商業發票。</p>
  </main>
</template>
