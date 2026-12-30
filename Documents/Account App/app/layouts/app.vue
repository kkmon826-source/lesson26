<script setup lang="ts">
const { user, company, memberships, logout, reload } = await useAuth();
const brand = await useBrand();
const route = useRoute();
const menuOpen = ref(false);

const items = [
  { to: "/app", label: "今日" },
  { to: "/app/snap", label: "影相入帳" },
  { to: "/app/assistant", label: "問數" },
  { to: "/app/quotes", label: "報價單" },
  { to: "/app/invoices", label: "發票" },
  { to: "/app/transactions", label: "收支" },
  { to: "/app/bills", label: "要俾嘅單" },
  { to: "/app/contacts", label: "客戶同供應商" },
  { to: "/app/reconcile", label: "銀行對數" },
  { to: "/app/reminders", label: "提醒" },
  { to: "/app/reports", label: "詳細報表" },
  { to: "/app/settings", label: "公司設定" },
  { to: "/app/billing", label: "訂閱" },
];

function isActive(path: string) {
  return route.path === path || (path !== "/app" && route.path.startsWith(path));
}

async function switchCompany(event: Event) {
  const companyId = (event.target as HTMLSelectElement).value;
  await $fetch("/api/companies/select", { method: "POST", body: { companyId } });
  await reload();
  await navigateTo("/app");
}

async function signOut() {
  await logout();
  await navigateTo("/login");
}
</script>

<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
    <aside class="app-aside border-b-2 lg:min-h-screen lg:border-b-0 lg:border-r-2">
      <div class="flex items-center justify-between px-4 py-4">
        <NuxtLink to="/app" class="shop-sign">
          <span class="shop-stamp">賬</span>
          <span class="shop-name">{{ brand }}</span>
        </NuxtLink>
        <button class="btn btn-ghost lg:hidden" type="button" @click="menuOpen = !menuOpen">選單</button>
      </div>
      <div :class="menuOpen ? 'block' : 'hidden lg:block'" class="px-4 pb-4">
        <p class="page-kicker mb-3">帳簿目錄</p>
        <label class="mb-4 block text-sm text-muted-foreground">
          目前公司
          <select class="field mt-1" :value="company?.id" @change="switchCompany">
            <option v-for="item in memberships" :key="item.company.id" :value="item.company.id">
              {{ item.company.name }}
            </option>
          </select>
        </label>
        <nav class="grid gap-1">
          <NuxtLink
            v-for="item in items"
            :key="item.to"
            :to="item.to"
            class="nav-item"
            :class="isActive(item.to) ? 'is-active' : ''"
            @click="menuOpen = false"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
        <p class="mt-4 text-sm text-muted-foreground">已登入：{{ user?.email }}</p>
        <button class="btn btn-ghost mt-2 w-full" type="button" @click="signOut">登出</button>
      </div>
    </aside>
    <main class="px-4 py-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>
