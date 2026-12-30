<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const { data: accountData } = await useAsyncData("snap-accounts", () => useRequestFetch()("/api/accounts"));
const preview = ref("");
const file = ref<File | null>(null);
const scanning = ref(false);
const saving = ref(false);
const notice = ref("");
const ready = ref(false);
const form = reactive({
  kind: "expense" as "income" | "expense",
  date: new Date().toISOString().slice(0, 10),
  amount: 0,
  categoryAccountId: "",
  paymentAccountId: "",
  memo: "",
  categoryName: "",
  paymentName: "",
});

function onFile(event: Event) {
  const picked = (event.target as HTMLInputElement).files?.[0] ?? null;
  file.value = picked;
  ready.value = false;
  notice.value = "";
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = picked ? URL.createObjectURL(picked) : "";
}

async function scan() {
  if (!file.value) {
    notice.value = "請先影相或選擇單據";
    return;
  }
  scanning.value = true;
  notice.value = "";
  try {
    const payload = new FormData();
    payload.append("file", file.value);
    const result = await $fetch<{
      scan: { kind: "income" | "expense"; date: string; amount: number; merchant: string; memo: string };
      categoryAccountId: string;
      categoryName: string;
      paymentAccountId: string;
      paymentName: string;
    }>("/api/receipts/scan", { method: "POST", body: payload });
    form.kind = result.scan.kind;
    form.date = result.scan.date;
    form.amount = result.scan.amount;
    form.memo = [result.scan.merchant, result.scan.memo].filter(Boolean).join(" · ");
    form.categoryAccountId = result.categoryAccountId;
    form.paymentAccountId = result.paymentAccountId;
    form.categoryName = result.categoryName;
    form.paymentName = result.paymentName;
    ready.value = true;
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能讀取單據，請再影過";
  } finally {
    scanning.value = false;
  }
}

watch(() => form.kind, (kind) => {
  const accounts = accountData.value?.accounts ?? [];
  const fallback = accounts.find((item: any) => item.code === (kind === "income" ? "4000" : "7900"));
  const current = accounts.find((item: any) => item.id === form.categoryAccountId);
  if (!current || current.type !== kind) {
    form.categoryAccountId = fallback?.id ?? "";
    form.categoryName = fallback?.name ?? "";
  }
});

async function save() {
  saving.value = true;
  notice.value = "";
  try {
    const created = await $fetch<{ id: string }>("/api/transactions", { method: "POST", body: form });
    if (file.value) {
      const payload = new FormData();
      payload.append("file", file.value);
      await $fetch(`/api/transactions/${created.id}/receipt`, { method: "POST", body: payload });
    }
    await navigateTo("/app");
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "入帳失敗";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div>
    <p class="page-kicker">入帳</p>
    <h1 class="mt-2 font-serif text-4xl">影相入帳</h1>
    <p class="mt-3 text-muted-foreground">影收據或者發票，AI 會讀金額同日子。你睇一睇，啱就確認。</p>

    <div class="card mt-6 grid gap-4 p-5 pl-6">
      <label class="btn btn-primary w-full cursor-pointer">
        影相或選擇相片
        <input class="hidden" type="file" accept="image/*" capture="environment" @change="onFile">
      </label>
      <img v-if="preview" :src="preview" alt="單據預覽" class="max-h-80 rounded-xl object-contain">
      <button class="btn btn-ghost" type="button" :disabled="scanning || !file" @click="scan">
        {{ scanning ? "AI 讀緊單據…" : "開始讀單據" }}
      </button>
    </div>

    <form v-if="ready" class="card mt-4 grid gap-4 p-5 pl-6" @submit.prevent="save">
      <p class="text-lg font-semibold">我睇到呢張係{{ form.kind === "income" ? "收入" : "支出" }} {{ formatHkd(form.amount) }}。啱唔啱？</p>
      <label>收入定支出
        <select v-model="form.kind" class="field mt-1">
          <option value="expense">支出</option>
          <option value="income">收入</option>
        </select>
      </label>
      <label>日期<input v-model="form.date" class="field mt-1" type="date" required></label>
      <label>金額<input v-model.number="form.amount" class="field mt-1" type="number" min="0.01" step="0.01" required></label>
      <p class="text-sm text-muted-foreground">自動分類：{{ form.categoryName }} · 用 {{ form.paymentName }}</p>
      <label>備註<input v-model="form.memo" class="field mt-1"></label>
      <button class="btn btn-primary" :disabled="saving">{{ saving ? "入帳中…" : "確認入帳" }}</button>
    </form>
    <p v-if="notice" class="mt-4 text-danger">{{ notice }}</p>
  </div>
</template>
