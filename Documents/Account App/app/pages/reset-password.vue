<script setup lang="ts">
definePageMeta({ layout: "default" });
const { isLoggedIn, resetPassword, reload } = await useAuth();
const route = useRoute();
const password = ref("");
const confirmPassword = ref("");
const notice = ref("");
const submitting = ref(false);
const ready = ref(false);
const canReset = ref(false);

onMounted(async () => {
  const code = typeof route.query.code === "string" ? route.query.code : "";
  const tokenHash = typeof route.query.token_hash === "string" ? route.query.token_hash : "";
  const type = typeof route.query.type === "string" ? route.query.type : "";

  if (code || (tokenHash && type === "recovery")) {
    const params = new URLSearchParams();
    if (code) params.set("code", code);
    if (tokenHash) params.set("token_hash", tokenHash);
    if (type) params.set("type", type);
    params.set("next", "/reset-password");
    await navigateTo(`/api/auth/callback?${params.toString()}`, { external: true });
    return;
  }

  await reload();
  canReset.value = isLoggedIn.value && route.query.error !== "invalid";
  ready.value = true;
});

async function onSubmit() {
  notice.value = "";
  if (password.value !== confirmPassword.value) {
    notice.value = "兩次輸入的密碼不相同";
    return;
  }

  submitting.value = true;
  try {
    await resetPassword(password.value);
    await navigateTo("/dashboard");
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "未能更新密碼";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="auth-shell">
    <p class="page-kicker">帳戶</p>
    <h1 class="mt-3 font-serif text-4xl">重設密碼</h1>
    <p v-if="!ready" class="mt-6 text-muted-foreground">檢查重設連結中…</p>
    <form v-else-if="canReset" class="card mt-6 grid gap-4 p-6 pl-7" @submit.prevent="onSubmit">
      <label>新密碼<input v-model="password" class="field mt-1" type="password" minlength="8" required></label>
      <label>確認新密碼<input v-model="confirmPassword" class="field mt-1" type="password" minlength="8" required></label>
      <button class="btn btn-primary" :disabled="submitting">{{ submitting ? "儲存中…" : "儲存新密碼" }}</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
    <div v-else class="card mt-6 grid gap-3 p-6 pl-7">
      <p>重設連結無效或已過期，請重新申請。</p>
      <NuxtLink to="/forgot-password" class="text-sm text-primary">再寄重設連結</NuxtLink>
    </div>
  </main>
</template>
