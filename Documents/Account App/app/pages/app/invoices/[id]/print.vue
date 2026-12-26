<script setup lang="ts">
definePageMeta({ middleware: "company", layout: false });
const route = useRoute();
const { data } = await useAsyncData(`print-${route.params.id}`, () => useRequestFetch()(`/api/invoices/${route.params.id}`));
</script>

<template>
  <main v-if="data" class="mx-auto max-w-3xl bg-white p-8 text-black">
    <button class="btn btn-primary mb-6" type="button" @click="window.print()">列印或儲存 PDF</button>
    <h1 class="font-serif text-3xl">發票 {{ data.invoice.number }}</h1>
    <p class="mt-2">{{ data.company.name }}</p>
    <p>客戶：{{ data.invoice.contact?.name }}</p>
    <p>日期：{{ data.invoice.issue_date }} · 到期：{{ data.invoice.due_date }}</p>
    <table class="mt-6 w-full">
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
    <p class="mt-6 text-right text-xl font-semibold">總額 {{ formatHkd(data.invoice.total) }}</p>
    <p class="mt-8 text-sm">香港沒有增值稅，本文件屬商業發票。</p>
  </main>
</template>
