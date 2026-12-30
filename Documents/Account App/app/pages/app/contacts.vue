<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data, refresh } = await useAsyncData("contacts", () => useRequestFetch()("/api/contacts"));
const form = reactive({ kind: "customer", name: "", email: "", phone: "", address: "" });
const notice = ref("");

async function save() {
  notice.value = "";
  try {
    await $fetch("/api/contacts", { method: "POST", body: form });
    form.name = "";
    await refresh();
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "儲存失敗";
  }
}
</script>

<template>
  <div>
    <p class="page-kicker">人名冊</p>
    <h1 class="mt-2 font-serif text-4xl">客戶同供應商</h1>
    <form class="card mt-6 grid gap-4 p-5 pl-6 md:grid-cols-2" @submit.prevent="save">
      <label>類型
        <select v-model="form.kind" class="field mt-1">
          <option value="customer">客戶</option>
          <option value="supplier">供應商</option>
          <option value="both">兩者</option>
        </select>
      </label>
      <label>名稱<input v-model="form.name" class="field mt-1" required></label>
      <label>電郵<input v-model="form.email" class="field mt-1" type="email"></label>
      <label>電話<input v-model="form.phone" class="field mt-1"></label>
      <label class="md:col-span-2">地址<input v-model="form.address" class="field mt-1"></label>
      <button class="btn btn-primary">新增</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
    <div class="card table-wrap mt-4">
      <table class="data">
        <thead><tr><th>名稱</th><th>類型</th><th>電郵</th><th>電話</th></tr></thead>
        <tbody>
          <tr v-for="item in data?.contacts ?? []" :key="item.id">
            <td>{{ item.name }}</td>
            <td>{{ item.kind === "customer" ? "客戶" : item.kind === "supplier" ? "供應商" : "兩者" }}</td>
            <td>{{ item.email }}</td>
            <td>{{ item.phone }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
