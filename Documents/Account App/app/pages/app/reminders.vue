<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data, refresh } = await useAsyncData("reminders", () => useRequestFetch()("/api/reminders"));

async function markDone(id: string) {
  await $fetch(`/api/reminders/${id}`, { method: "PATCH", body: { status: "done" } });
  await refresh();
}
async function overrideDate(id: string, value: string) {
  await $fetch(`/api/reminders/${id}`, { method: "PATCH", body: { overrideDueDate: value } });
  await refresh();
}
</script>

<template>
  <div>
    <p class="page-kicker">日子</p>
    <h1 class="mt-2 font-serif text-4xl">提醒</h1>
    <p class="mt-3 text-muted-foreground">{{ data?.disclaimer }}</p>
    <div class="card table-wrap mt-6">
      <table class="data">
        <thead><tr><th>限期</th><th>事項</th><th>說明</th><th>狀態</th><th></th></tr></thead>
        <tbody>
          <tr v-for="item in data?.reminders ?? []" :key="item.id">
            <td>
              <input class="field" type="date" :value="item.effectiveDueDate" @change="overrideDate(item.id, ($event.target as HTMLInputElement).value)">
            </td>
            <td>{{ item.title }}</td>
            <td>{{ item.notes }}</td>
            <td>{{ item.status === "done" ? "已完成" : "未完成" }}</td>
            <td><button v-if="item.status !== 'done'" class="btn btn-ghost" type="button" @click="markDone(item.id)">標記完成</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
