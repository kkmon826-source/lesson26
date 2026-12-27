<script setup lang="ts">
type Testimonial = {
  id: string;
  author_name: string;
  author_org: string;
  content: string;
  rating: number;
};

const { data } = await useFetch<{ testimonials: Testimonial[] }>("/api/testimonials");
const testimonials = computed(() => data.value?.testimonials ?? []);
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

    <section class="mt-16">
      <p class="text-sm font-semibold tracking-[0.18em] text-primary">小店日常</p>
      <h2 class="mt-3 max-w-3xl font-serif text-3xl sm:text-4xl">呢啲麻煩，係咪你每個禮拜都遇到？</h2>
      <p class="mt-4 max-w-2xl text-muted-foreground">
        唔係你唔識做生意，係單據、銀行紀錄同未收款項散晒。等到月尾先執，已經冇時間，亦都冇心情。
      </p>
      <div class="mt-8 grid gap-5 md:grid-cols-3">
        <article class="card p-6">
          <p class="pain-mark">01</p>
          <h3 class="mt-4 font-serif text-2xl">收工之後，仲要對住一疊單據？</h3>
          <p class="mt-3 text-sm leading-7 text-muted-foreground">
            收據塞喺銀包，轉帳截圖留喺手機。臨瞓先開始入數，第二朝已經唔記得邊張未記。
          </p>
        </article>
        <article class="card p-6">
          <p class="pain-mark">02</p>
          <h3 class="mt-4 font-serif text-2xl">想知今個月賺定蝕，都要周圍搵？</h3>
          <p class="mt-3 text-sm leading-7 text-muted-foreground">
            數字散喺簿仔、銀行 app 同對話紀錄。問一句「而家仲有幾多錢」，往往要等好耐先答到。
          </p>
        </article>
        <article class="card p-6">
          <p class="pain-mark">03</p>
          <h3 class="mt-4 font-serif text-2xl">報價、發票同追數，各做各？</h3>
          <p class="mt-3 text-sm leading-7 text-muted-foreground">
            客人問進度、到期日同未付款項，冇一個地方一次過睇晒。漏單、漏收，最後都係自己蝕時間。
          </p>
        </article>
      </div>
      <div class="card mt-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="font-serif text-2xl">如果以上有一句講中你，就唔好再拖到月尾。</p>
          <p class="mt-2 text-sm text-muted-foreground">影張相入帳，開口問數，一頁睇晒收入、支出同利潤。</p>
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
