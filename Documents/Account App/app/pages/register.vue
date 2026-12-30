<script setup lang="ts">
definePageMeta({ middleware: "guest", layout: "default" });
const { register } = await useAuth();
const { data: pricingData } = await useFetch<{ section: { intro: string } }>("/api/pricing");
const email = ref("");
const password = ref("");
const notice = ref("");
const submitting = ref(false);

async function onSubmit() {
  submitting.value = true;
  notice.value = "";
  try {
    await register(email.value, password.value);
    await navigateTo("/dashboard");
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "註冊失敗";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="auth-shell">
    <p class="page-kicker">開舖記帳</p>
    <h1 class="mt-3 font-serif text-4xl">註冊</h1>
    <p class="mt-3 text-muted-foreground">{{ pricingData?.section.intro }}</p>
    <form class="card mt-6 grid gap-4 p-6 pl-7" @submit.prevent="onSubmit">
      <label>電郵<input v-model="email" class="field mt-1" type="email" required></label>
      <label>密碼<input v-model="password" class="field mt-1" type="password" minlength="8" required></label>
      <button class="btn btn-primary" :disabled="submitting">{{ submitting ? "註冊中…" : "建立帳號" }}</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
  </main>
</template>
