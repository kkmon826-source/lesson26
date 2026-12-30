<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: contacts } = await useAsyncData("invoice-contacts", () => useRequestFetch()("/api/contacts"));
const form = reactive({
  contactId: "",
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date().toISOString().slice(0, 10),
  notes: "",
  lines: [{ description: "", quantity: 1, unitPrice: 0 }],
});
const notice = ref("");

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
    <p class="page-kicker">出單</p>
    <h1 class="mt-2 font-serif text-4xl">開發票</h1>
    <p class="mt-3 text-muted-foreground">填客戶同項目就得，唔使揀會計科目。</p>
    <form class="card mt-6 grid gap-4 p-5 pl-6" @submit.prevent="save">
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
      <div v-for="(line, index) in form.lines" :key="index" class="grid gap-3 md:grid-cols-3">
        <input v-model="line.description" class="field" placeholder="項目">
        <input v-model.number="line.quantity" class="field" type="number" min="0.01" step="0.01">
        <input v-model.number="line.unitPrice" class="field" type="number" min="0" step="0.01">
      </div>
      <button class="btn btn-ghost" type="button" @click="form.lines.push({ description: '', quantity: 1, unitPrice: 0 })">加一行</button>
      <label>備註<textarea v-model="form.notes" class="field mt-1" /></label>
      <button class="btn btn-primary">儲存發票</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
  </div>
</template>
