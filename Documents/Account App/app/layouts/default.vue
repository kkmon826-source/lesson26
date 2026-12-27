<script setup lang="ts">
const { user, isLoggedIn, logout } = await useAuth();

async function signOut() {
  await logout();
  await navigateTo("/login");
}
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-border bg-white">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <NuxtLink to="/" class="font-serif text-2xl">小店賬房</NuxtLink>
        <div class="flex flex-wrap items-center justify-end gap-3">
          <template v-if="isLoggedIn">
            <span class="text-sm text-muted-foreground">已登入：{{ user?.email }}</span>
            <NuxtLink to="/dashboard" class="btn btn-ghost">儀表板</NuxtLink>
            <button class="btn btn-primary" type="button" @click="signOut">登出</button>
          </template>
          <template v-else>
            <span class="text-sm text-muted-foreground">未登入</span>
            <NuxtLink to="/login" class="btn btn-ghost">登入</NuxtLink>
            <NuxtLink to="/register" class="btn btn-primary">註冊</NuxtLink>
          </template>
        </div>
      </div>
    </header>
    <slot />
  </div>
</template>
