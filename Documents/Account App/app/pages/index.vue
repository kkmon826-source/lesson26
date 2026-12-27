<script setup lang="ts">
type Testimonial = {
  id: string;
  author_name: string;
  author_org: string;
  content: string;
  rating: number;
};

type PainPoint = {
  id: string;
  mark: string;
  title: string;
  body: string;
};

const { data } = await useFetch<{ testimonials: Testimonial[] }>("/api/testimonials");
const testimonials = computed(() => data.value?.testimonials ?? []);
const { data: painData } = await useFetch<{
  section: {
    eyebrow: string;
    title: string;
    intro: string;
    cta_title: string;
    cta_body: string;
  };
  points: PainPoint[];
}>("/api/pain-points");
const painSection = computed(() => painData.value?.section);
const painPoints = computed(() => painData.value?.points ?? []);
const brand = await useBrand();
</script>

<template>
  <main class="mx-auto max-w-6xl px-4 py-16">
    <p class="text-sm font-semibold tracking-[0.18em] text-primary">香港小店</p>
    <h1 class="mt-3 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl">唔識會計？沒問題。影張相，AI 幫你記帳，你只需要睇個數字。</h1>
    <p class="mt-5 max-w-2xl text-lg text-muted-foreground">
      影收據就入帳，用日常說話問「今個月賺咗幾多？」，一頁睇收入、支出同利潤。未收錢同稅務截止日會自動提醒，報價單同發票一撳就出。
    </p>
    <div class="mt-8 grid gap-4 md:grid-cols-3">
      <div class="card p-5"><p class="font-semibold">影相入帳</p><p class="mt-2 text-sm text-muted-foreground">唔使揀會計科目，AI 幫你睇單據。</p></div>
      <div class="card p-5"><p class="font-semibold">開口問數</p><p class="mt-2 text-sm text-muted-foreground">直接問而家有幾多錢、邊個客未俾錢。</p></div>
      <div class="card p-5"><p class="font-semibold">一頁睇晒</p><p class="mt-2 text-sm text-muted-foreground">收入、支出、利潤用顏色分開，唔使睇報表。</p></div>
    </div>
    <div class="mt-8 flex flex-wrap gap-3">
      <NuxtLink to="/register" class="btn btn-primary">開始使用</NuxtLink>
      <NuxtLink to="/login" class="btn btn-ghost">已有帳號</NuxtLink>
    </div>

    <section v-if="painSection && painPoints.length" class="mt-16">
      <p class="text-sm font-semibold tracking-[0.18em] text-primary">{{ painSection.eyebrow }}</p>
      <h2 class="mt-3 max-w-3xl font-serif text-3xl sm:text-4xl">{{ painSection.title }}</h2>
      <p class="mt-4 max-w-2xl text-muted-foreground">
        {{ painSection.intro }}
      </p>
      <div class="mt-8 grid gap-5 md:grid-cols-3">
        <article v-for="item in painPoints" :key="item.id" class="card p-6">
          <p class="pain-mark">{{ item.mark }}</p>
          <h3 class="mt-4 font-serif text-2xl">{{ item.title }}</h3>
          <p class="mt-3 text-sm leading-7 text-muted-foreground">
            {{ item.body }}
          </p>
        </article>
      </div>
      <div class="card mt-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="font-serif text-2xl">{{ painSection.cta_title }}</p>
          <p class="mt-2 text-sm text-muted-foreground">{{ painSection.cta_body }}</p>
        </div>
        <NuxtLink to="/register" class="btn btn-primary shrink-0">立即開始用 {{ brand }}</NuxtLink>
      </div>
    </section>

    <section v-if="testimonials.length" class="mt-16">
      <p class="text-sm font-semibold tracking-[0.18em] text-primary">用戶好評</p>
      <h2 class="mt-3 font-serif text-3xl">小店老闆點樣用 {{ brand }}</h2>
      <div class="mt-8 grid gap-5 md:grid-cols-3">
        <article v-for="item in testimonials" :key="item.id" class="card p-6 shadow-sm">
          <p class="testimonial-stars" :aria-label="`${item.rating} 粒星好評`">
            <span v-for="star in 5" :key="star" :class="star <= item.rating ? 'is-on' : ''">★</span>
          </p>
          <p class="mt-4"><span class="testimonial-quote">{{ item.content }}</span></p>
          <p class="testimonial-author">- {{ item.author_name }}, {{ item.author_org }}</p>
        </article>
      </div>
    </section>
  </main>
</template>
