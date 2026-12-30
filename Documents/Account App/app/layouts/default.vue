<script setup lang="ts">
const { user, isLoggedIn, logout } = await useAuth();
const brand = await useBrand();

async function signOut() {
  await logout();
  await navigateTo("/login");
}
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="site-header">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <NuxtLink to="/" class="shop-sign">
          <span class="shop-stamp">賬</span>
          <span class="shop-name">{{ brand }}</span>
        </NuxtLink>
        <div class="flex flex-wrap items-center justify-end gap-3">
          <template v-if="isLoggedIn">
            <span class="text-sm text-muted-foreground">已登入：{{ user?.email }}</span>
            <NuxtLink to="/dashboard" class="btn btn-ghost">儀表板</NuxtLink>
            <button class="btn btn-primary" type="button" @click="signOut">登出</button>
          </template>
          <template v-else>
            <span class="hidden text-sm text-muted-foreground sm:inline">未登入</span>
            <NuxtLink to="/pricing" class="btn btn-ghost">收費</NuxtLink>
            <NuxtLink to="/login" class="btn btn-ghost">登入</NuxtLink>
            <NuxtLink to="/register" class="btn btn-primary">註冊</NuxtLink>
          </template>
        </div>
      </div>
    </header>
    <div class="flex-1">
      <slot />
    </div>
    <footer class="site-footer">
      <div class="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 {{ brand }} · 香港小店記帳</p>
        <nav class="flex flex-wrap gap-4">
          <NuxtLink to="/pricing" class="hover:text-foreground">收費</NuxtLink>
          <NuxtLink to="/terms" class="hover:text-foreground">服務條款</NuxtLink>
          <NuxtLink to="/privacy" class="hover:text-foreground">隱私政策</NuxtLink>
          <NuxtLink to="/contact" class="hover:text-foreground">聯絡我們</NuxtLink>
        </nav>
      </div>
    </footer>
  </div>
</template>
