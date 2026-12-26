<template>
  <div class="min-h-screen">
    <header class="border-b border-border bg-white">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <NuxtLink to="/" class="font-serif text-2xl">小店賬房</NuxtLink>
        <div class="flex gap-3">
          <NuxtLink to="/login" class="btn btn-ghost">登入</NuxtLink>
          <NuxtLink to="/register" class="btn btn-primary">註冊</NuxtLink>
        </div>
      </div>
    </header>
    <slot />
  </div>
</template>
