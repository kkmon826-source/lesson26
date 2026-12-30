<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data } = await useAsyncData("invoices", () => useRequestFetch()("/api/invoices"));
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3">
      <div>
        <p class="page-kicker">出單</p>
        <h1 class="mt-2 font-serif text-4xl">發票</h1>
      </div>
      <NuxtLink to="/app/invoices/new" class="btn btn-primary">開發票</NuxtLink>
    </div>
    <div class="card table-wrap mt-6">
      <table class="data">
        <thead><tr><th>編號</th><th>客戶</th><th>到期日</th><th>總額</th><th>未收</th><th>狀態</th></tr></thead>
        <tbody>
          <tr v-for="item in data?.invoices ?? []" :key="item.id">
            <td><NuxtLink :to="`/app/invoices/${item.id}`" class="text-primary">{{ item.number }}</NuxtLink></td>
            <td>{{ item.contact?.name }}</td>
            <td>{{ item.due_date }} <span v-if="item.overdue" class="text-danger">逾期</span></td>
            <td>{{ formatHkd(item.total) }}</td>
            <td>{{ formatHkd(item.outstanding) }}</td>
            <td>{{ item.status === "draft" ? "草稿" : item.status === "sent" ? "未收" : item.status === "partial" ? "收咗一部分" : item.status === "paid" ? "已收清" : "已作廢" }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
