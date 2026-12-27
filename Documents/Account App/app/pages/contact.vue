<script setup lang="ts">
const brand = await useBrand();
useHead({ title: () => `聯絡我們 — ${brand.value}` });

const { data } = await useFetch<{
  contact: {
    email: string;
    reply_method: string;
    reply_note: string;
    intro: string;
  };
}>("/api/contact");

const contact = computed(() => data.value?.contact);
const name = ref("");
const email = ref("");
const topic = ref("一般查詢");
const message = ref("");
const notice = ref("");

function onSubmit() {
  notice.value = "已收到你填寫嘅內容。呢頁而家只完成版面，訊息尚未送出。";
}
</script>

<template>
  <main class="mx-auto max-w-6xl px-4 py-16">
    <p class="text-sm font-semibold tracking-[0.18em] text-primary">支援</p>
    <h1 class="mt-3 font-serif text-4xl">聯絡我們</h1>
    <p class="mt-4 max-w-2xl text-muted-foreground">
      {{ contact?.intro }}
    </p>

    <div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section class="grid content-start gap-4 self-start">
        <article class="card p-5">
          <p class="text-sm text-muted-foreground">電郵</p>
          <p class="mt-2 font-semibold">{{ contact?.email }}</p>
        </article>
        <article class="card p-5">
          <p class="text-sm text-muted-foreground">回覆方式</p>
          <p class="mt-2 font-semibold">{{ contact?.reply_method }}</p>
          <p class="mt-1 text-sm text-muted-foreground">{{ contact?.reply_note }}</p>
        </article>
      </section>

      <form class="card grid gap-4 p-6" @submit.prevent="onSubmit">
        <label>
          姓名
          <input v-model="name" class="field mt-1" type="text" autocomplete="name" required>
        </label>
        <label>
          電郵
          <input v-model="email" class="field mt-1" type="email" autocomplete="email" required>
        </label>
        <label>
          查詢類別
          <select v-model="topic" class="field mt-1">
            <option>一般查詢</option>
            <option>帳戶問題</option>
            <option>功能意見</option>
            <option>私隱查詢</option>
          </select>
        </label>
        <label>
          訊息
          <textarea v-model="message" class="field mt-1 min-h-36 py-3" required />
        </label>
        <button class="btn btn-primary" type="submit">送出訊息</button>
        <p v-if="notice" class="text-sm text-muted-foreground">{{ notice }}</p>
      </form>
    </div>
  </main>
</template>
