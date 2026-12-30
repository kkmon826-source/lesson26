<script setup lang="ts">
definePageMeta({ middleware: "auth" });
const { reload } = await useAuth();
const form = reactive({
  name: "",
  brNumber: "",
  incorporationDate: "",
  yearEndMonth: 3,
  yearEndDay: 31,
  brExpiryDate: "",
  hasEmployees: false,
  hasTaxRepresentative: false,
  eFiling: true,
});
const notice = ref("");

async function onSubmit() {
  notice.value = "";
  try {
    await $fetch("/api/companies", { method: "POST", body: form });
    await reload();
    await navigateTo("/app");
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "無法建立公司";
  }
}
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 py-12">
    <p class="page-kicker">開舖</p>
    <h1 class="mt-3 font-serif text-4xl">建立公司</h1>
    <p class="mt-3 text-muted-foreground">每間公司嘅賬目會分開。之後可以再邀請同事。</p>
    <form class="card mt-6 grid gap-4 p-6 pl-7" @submit.prevent="onSubmit">
      <label>公司名稱<input v-model="form.name" class="field mt-1" required></label>
      <label>商業登記號碼<input v-model="form.brNumber" class="field mt-1"></label>
      <label>註冊日期<input v-model="form.incorporationDate" class="field mt-1" type="date"></label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label>財政年度完結月<input v-model.number="form.yearEndMonth" class="field mt-1" type="number" min="1" max="12"></label>
        <label>財政年度完結日<input v-model.number="form.yearEndDay" class="field mt-1" type="number" min="1" max="31"></label>
      </div>
      <label>商業登記證到期日<input v-model="form.brExpiryDate" class="field mt-1" type="date"></label>
      <label class="flex items-center gap-2"><input v-model="form.hasEmployees" type="checkbox"> 有僱員</label>
      <label class="flex items-center gap-2"><input v-model="form.hasTaxRepresentative" type="checkbox"> 已委任稅務代表</label>
      <label class="flex items-center gap-2"><input v-model="form.eFiling" type="checkbox"> 打算電子報稅</label>
      <button class="btn btn-primary">建立公司並開始記賬</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
  </main>
</template>
