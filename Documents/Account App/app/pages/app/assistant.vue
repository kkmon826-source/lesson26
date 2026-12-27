<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const question = ref("");
const notice = ref("");
const loading = ref(false);
const messages = ref<Array<{ role: "user" | "assistant"; text: string }>>([
  { role: "assistant", text: "你好，想知咩數？可以直接問「我而家有幾多錢？」或者「今個月賺咗幾多？」" },
]);
const chips = ["我而家有幾多錢？", "今個月賺咗幾多？", "邊個客未俾錢？", "下一個截止日期係幾時？"];

async function ask(text = question.value) {
  const content = text.trim();
  if (!content) return;
  messages.value.push({ role: "user", text: content });
  question.value = "";
  loading.value = true;
  notice.value = "";
  try {
    const result = await $fetch<{ answer: string }>("/api/assistant", { method: "POST", body: { question: content } });
    messages.value.push({ role: "assistant", text: result.answer });
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "而家未能回答";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div>
    <h1 class="font-serif text-4xl">問數</h1>
    <p class="mt-3 text-muted-foreground">好似 WhatsApp 咁問。數字由系統查出，我只負責用淺白說話講。呢度唔提供稅務意見。</p>
    <div class="mt-4 flex flex-wrap gap-2">
      <button v-for="chip in chips" :key="chip" class="btn btn-ghost" type="button" @click="ask(chip)">{{ chip }}</button>
    </div>
    <section class="card mt-4 grid gap-3 p-5">
      <div
        v-for="(item, index) in messages"
        :key="index"
        class="max-w-[85%] rounded-2xl px-4 py-3"
        :class="item.role === 'user' ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'"
      >
        {{ item.text }}
      </div>
      <p v-if="loading" class="text-sm text-muted-foreground">整理緊…</p>
    </section>
    <form class="mt-4 flex gap-3" @submit.prevent="ask()">
      <input v-model="question" class="field" placeholder="例如：今個月使咗幾多？">
      <button class="btn btn-primary" :disabled="loading">送出</button>
    </form>
    <p v-if="notice" class="mt-3 text-danger">{{ notice }}</p>
  </div>
</template>
