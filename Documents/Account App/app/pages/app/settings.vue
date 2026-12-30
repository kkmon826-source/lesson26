<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: companyData, refresh } = await useAsyncData("company-settings", () => useRequestFetch()("/api/company"));
const { data: memberData, refresh: refreshMembers } = await useAsyncData("company-members", () => useRequestFetch()("/api/company/members"));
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
const invite = reactive({ email: "", role: "bookkeeper" });
const notice = ref("");

watch(companyData, (value) => {
  const company = value?.company;
  if (!company) return;
  form.name = company.name;
  form.brNumber = company.br_number || "";
  form.incorporationDate = company.incorporation_date || "";
  form.yearEndMonth = company.year_end_month;
  form.yearEndDay = company.year_end_day;
  form.brExpiryDate = company.br_expiry_date || "";
  form.hasEmployees = company.has_employees;
  form.hasTaxRepresentative = company.has_tax_representative;
  form.eFiling = company.e_filing;
}, { immediate: true });

async function save() {
  notice.value = "";
  try {
    await $fetch("/api/company", { method: "PATCH", body: form });
    await refresh();
    notice.value = "已儲存";
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "儲存失敗";
  }
}

async function inviteMember() {
  await $fetch("/api/company/members", { method: "POST", body: invite });
  invite.email = "";
  await refreshMembers();
}
</script>

<template>
  <div>
    <p class="page-kicker">舖頭資料</p>
    <h1 class="mt-2 font-serif text-4xl">公司設定</h1>
    <form class="card mt-6 grid gap-4 p-5 pl-6" @submit.prevent="save">
      <label>公司名稱<input v-model="form.name" class="field mt-1"></label>
      <label>商業登記號碼<input v-model="form.brNumber" class="field mt-1"></label>
      <label>註冊日期<input v-model="form.incorporationDate" class="field mt-1" type="date"></label>
      <div class="grid gap-4 md:grid-cols-2">
        <label>年結月<input v-model.number="form.yearEndMonth" class="field mt-1" type="number" min="1" max="12"></label>
        <label>年結日<input v-model.number="form.yearEndDay" class="field mt-1" type="number" min="1" max="31"></label>
      </div>
      <label>商業登記證到期日<input v-model="form.brExpiryDate" class="field mt-1" type="date"></label>
      <label class="flex items-center gap-2"><input v-model="form.hasEmployees" type="checkbox"> 有僱員</label>
      <label class="flex items-center gap-2"><input v-model="form.hasTaxRepresentative" type="checkbox"> 已委任稅務代表</label>
      <label class="flex items-center gap-2"><input v-model="form.eFiling" type="checkbox"> 打算電子報稅</label>
      <button class="btn btn-primary">儲存</button>
    </form>

    <section class="card mt-6 p-5 pl-6">
      <h2 class="text-xl font-semibold">成員</h2>
      <ul class="mt-3 grid gap-2">
        <li v-for="item in memberData?.members ?? []" :key="item.userId">{{ item.email }} · {{ item.role }}</li>
      </ul>
      <form class="mt-4 grid gap-3 md:grid-cols-3" @submit.prevent="inviteMember">
        <input v-model="invite.email" class="field" type="email" placeholder="同事電郵" required>
        <select v-model="invite.role" class="field">
          <option value="bookkeeper">記賬</option>
          <option value="viewer">只讀</option>
        </select>
        <button class="btn btn-primary">邀請</button>
      </form>
    </section>
    <p v-if="notice" class="mt-3">{{ notice }}</p>
    <div class="mt-6 flex flex-wrap gap-3">
      <NuxtLink to="/app/billing" class="btn btn-primary">管理訂閱</NuxtLink>
      <NuxtLink to="/companies/new" class="btn btn-ghost">再開一間公司</NuxtLink>
    </div>
  </div>
</template>
