<script setup lang="ts">
const brand = await useBrand();
useHead({ title: () => `服務條款 — ${brand.value}` });

type SiteSection = { heading: string; body: string };
const { data } = await useFetch<{
  page: {
    eyebrow: string;
    title: string;
    updated_label: string;
    sections: SiteSection[];
  };
}>("/api/site-pages", { query: { slug: "terms" } });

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
        <p class="mt-3 leading-7 text-muted-foreground">{{ section.body }}</p>
      </section>
    </div>
  </main>
</template>
