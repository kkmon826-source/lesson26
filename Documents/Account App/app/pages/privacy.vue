<script setup lang="ts">
const brand = await useBrand();
useHead({ title: () => `隱私政策 — ${brand.value}` });

type SiteSection = { heading: string; body: string };
const { data } = await useFetch<{
  page: {
    eyebrow: string;
    title: string;
    updated_label: string;
    sections: SiteSection[];
  };
}>("/api/site-pages", { query: { slug: "privacy" } });

const page = computed(() => data.value?.page);
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <p class="text-sm font-semibold tracking-[0.18em] text-primary">{{ page?.eyebrow }}</p>
    <h1 class="mt-3 font-serif text-4xl">{{ page?.title }}</h1>
    <p class="mt-4 text-muted-foreground">{{ page?.updated_label }}</p>

    <div class="card mt-8 grid gap-8 p-6 sm:p-8">
      <section v-for="section in page?.sections || []" :key="section.heading">
        <h2 class="font-serif text-2xl">{{ section.heading }}</h2>
        <p class="mt-3 leading-7 text-muted-foreground">
          <template v-if="section.heading === '5. 你的選擇'">
            你可以喺帳戶內查閱同更新公司資料。如要查詢、更正或刪除個人資料，可以經
            <NuxtLink to="/contact" class="font-medium text-primary">聯絡頁面</NuxtLink>
            同我哋聯絡。
          </template>
          <template v-else>{{ section.body }}</template>
        </p>
      </section>
    </div>
  </main>
</template>
