<script setup lang="ts">
const brand = await useBrand();
useHead({ title: () => `收費 — ${brand.value}` });
const { isLoggedIn } = await useAuth();

type PricingPlan = {
  id: string;
  plan_key: string;
  name: string;
  price_label: string;
  period_label: string;
  features: string[];
  cta_label: string;
  featured: boolean;
};

const { data } = await useFetch<{
  section: {
    eyebrow: string;
    title: string;
    intro: string;
  };
  plans: PricingPlan[];
}>("/api/pricing");

const section = computed(() => data.value?.section);
const plans = computed(() => data.value?.plans ?? []);

function planLink(planKey: string) {
  if (planKey === "trial") return isLoggedIn.value ? "/app" : "/register";
  return isLoggedIn.value ? "/app/billing" : "/register";
}
</script>

<template>
  <main class="mx-auto max-w-6xl px-4 py-12 sm:py-16">
    <p class="page-kicker">{{ section?.eyebrow }}</p>
    <h1 class="mt-3 max-w-3xl font-serif text-4xl sm:text-5xl">{{ section?.title }}</h1>
    <p class="mt-4 max-w-2xl text-lg text-muted-foreground">
      {{ section?.intro }}
    </p>

    <div class="mt-10 grid gap-5 lg:grid-cols-3">
      <article
        v-for="plan in plans"
        :key="plan.id"
        class="card p-6 pl-7"
        :class="plan.featured ? 'price-featured' : ''"
      >
        <p class="page-kicker">{{ plan.name }}</p>
        <p class="mt-4 font-serif text-4xl">{{ plan.price_label }}</p>
        <p class="mt-1 text-muted-foreground">{{ plan.period_label }}</p>
        <ul class="mt-5 grid gap-2 text-sm leading-7">
          <li v-for="feature in plan.features" :key="feature">{{ feature }}</li>
        </ul>
        <NuxtLink
          :to="planLink(plan.plan_key)"
          class="btn mt-6"
          :class="plan.plan_key === 'trial' ? 'btn-ghost' : 'btn-primary'"
        >
          {{ plan.cta_label }}
        </NuxtLink>
      </article>
    </div>
  </main>
</template>
