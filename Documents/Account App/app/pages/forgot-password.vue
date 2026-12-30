<script setup lang="ts">
definePageMeta({ middleware: "guest", layout: "default" });
const { requestPasswordReset } = await useAuth();
const email = ref("");
const notice = ref("");
const sent = ref(false);
const submitting = ref(false);

async function onSubmit() {
  submitting.value = true;
  notice.value = "";
  try {
    await requestPasswordReset(email.value);
    sent.value = true;
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能寄出重設電郵";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="auth-shell">
    <p class="page-kicker">帳戶</p>
    <h1 class="mt-3 font-serif text-4xl">忘記密碼</h1>
    <p class="mt-3 text-muted-foreground">輸入註冊電郵，我們會寄重設密碼連結給你。</p>
    <form v-if="!sent" class="card mt-6 grid gap-4 p-6 pl-7" @submit.prevent="onSubmit">
      <label>電郵<input v-model="email" class="field mt-1" type="email" required></label>
      <button class="btn btn-primary" :disabled="submitting">{{ submitting ? "寄出中…" : "寄出重設連結" }}</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
      <NuxtLink to="/login" class="text-sm text-primary">返回登入</NuxtLink>
    </form>
    <div v-else class="card mt-6 grid gap-3 p-6 pl-7">
      <p>若呢個電郵有帳號，你會收到重設密碼電郵。請用同一個瀏覽器打開連結。</p>
      <NuxtLink to="/login" class="text-sm text-primary">返回登入</NuxtLink>
    </div>
  </main>
</template>
