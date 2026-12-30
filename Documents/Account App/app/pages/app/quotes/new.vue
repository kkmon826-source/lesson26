<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: contacts } = await useAsyncData("quote-contacts", () => useRequestFetch()("/api/contacts"));
const form = reactive({
  contactId: "",
  issueDate: new Date().toISOString().slice(0, 10),
  validUntil: new Date().toISOString().slice(0, 10),
  notes: "",
  lines: [{ description: "", quantity: 1, unitPrice: 0 }],
});
const notice = ref("");

async function save() {
  notice.value = "";
  try {
    const result = await $fetch<{ quote: { id: string } }>("/api/quotes", { method: "POST", body: form });
    await navigateTo(`/app/quotes/${result.quote.id}`);
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "無法建立報價單";
  }
}
</script>

<template>
  <div>
    <p class="page-kicker">出單</p>
    <h1 class="mt-2 font-serif text-4xl">開報價單</h1>
    <form class="card mt-6 grid gap-4 p-5 pl-6" @submit.prevent="save">
      <label>客戶
        <select v-model="form.contactId" class="field mt-1" required>
          <option value="">請選擇</option>
          <option v-for="item in contacts?.contacts ?? []" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <div class="grid gap-4 md:grid-cols-2">
        <label>日期<input v-model="form.issueDate" class="field mt-1" type="date"></label>
        <label>有效至<input v-model="form.validUntil" class="field mt-1" type="date"></label>
      </div>
      <div v-for="(line, index) in form.lines" :key="index" class="grid gap-3 md:grid-cols-3">
        <input v-model="line.description" class="field" placeholder="項目">
        <input v-model.number="line.quantity" class="field" type="number" min="0.01" step="0.01">
        <input v-model.number="line.unitPrice" class="field" type="number" min="0" step="0.01">
      </div>
      <button class="btn btn-ghost" type="button" @click="form.lines.push({ description: '', quantity: 1, unitPrice: 0 })">加一行</button>
      <label>備註<textarea v-model="form.notes" class="field mt-1" /></label>
      <button class="btn btn-primary">儲存報價單</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
  </div>
</template>
