<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data, error } = await useAsyncData("quotes", () => useRequestFetch()("/api/quotes"));
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3">
      <div>
        <p class="page-kicker">出單</p>
        <h1 class="mt-2 font-serif text-4xl">報價單</h1>
      </div>
      <NuxtLink to="/app/quotes/new" class="btn btn-primary">開報價單</NuxtLink>
    </div>
    <p v-if="error" class="mt-4 text-danger">未能讀取報價單。請先喺 Supabase 執行報價單資料表更新。</p>
    <div class="card table-wrap mt-6">
      <table class="data">
        <thead><tr><th>編號</th><th>客戶</th><th>日期</th><th>總額</th><th>狀態</th></tr></thead>
        <tbody>
          <tr v-for="item in data?.quotes ?? []" :key="item.id">
            <td><NuxtLink :to="`/app/quotes/${item.id}`" class="text-primary">{{ item.number }}</NuxtLink></td>
            <td>{{ item.contact?.name }}</td>
            <td>{{ item.issue_date }}</td>
            <td>{{ formatHkd(item.total) }}</td>
            <td>{{ item.status === "accepted" ? "已轉發票" : item.status === "void" ? "已作廢" : "報價中" }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
