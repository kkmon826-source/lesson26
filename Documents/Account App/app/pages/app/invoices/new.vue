<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: contacts } = await useAsyncData("invoice-contacts", () => useRequestFetch()("/api/contacts"));
const { data: accounts } = await useAsyncData("invoice-accounts", () => useRequestFetch()("/api/accounts"));
const incomeAccounts = computed(() => (accounts.value?.accounts ?? []).filter((item: any) => item.type === "income"));
const form = reactive({
  contactId: "",
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date().toISOString().slice(0, 10),
  notes: "",
  lines: [{ description: "", quantity: 1, unitPrice: 0, accountId: "" }],
});
const notice = ref("");

watch(incomeAccounts, (value) => {
  if (value[0] && !form.lines[0].accountId) form.lines[0].accountId = value[0].id;
}, { immediate: true });

async function save() {
  notice.value = "";
  try {
    const result = await $fetch<{ invoice: { id: string } }>("/api/invoices", { method: "POST", body: form });
    await navigateTo(`/app/invoices/${result.invoice.id}`);
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "無法建立發票";
  }
}
</script>

<template>
  <div>
    <h1 class="font-serif text-4xl">開新發票</h1>
    <form class="card mt-6 grid gap-4 p-5" @submit.prevent="save">
      <label>客戶
        <select v-model="form.contactId" class="field mt-1" required>
          <option value="">請選擇</option>
          <option v-for="item in contacts?.contacts ?? []" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <div class="grid gap-4 md:grid-cols-2">
        <label>發票日期<input v-model="form.issueDate" class="field mt-1" type="date"></label>
        <label>到期日<input v-model="form.dueDate" class="field mt-1" type="date"></label>
      </div>
      <div v-for="(line, index) in form.lines" :key="index" class="grid gap-3 md:grid-cols-4">
        <input v-model="line.description" class="field" placeholder="項目">
        <input v-model.number="line.quantity" class="field" type="number" min="0.01" step="0.01">
        <input v-model.number="line.unitPrice" class="field" type="number" min="0" step="0.01">
        <select v-model="line.accountId" class="field">
          <option v-for="item in incomeAccounts" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </div>
      <button class="btn btn-ghost" type="button" @click="form.lines.push({ description: '', quantity: 1, unitPrice: 0, accountId: incomeAccounts[0]?.id || '' })">加一行</button>
      <label>備註<textarea v-model="form.notes" class="field mt-1" /></label>
      <button class="btn btn-primary">儲存草稿</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
  </div>
</template>
