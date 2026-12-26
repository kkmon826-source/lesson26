<script setup lang="ts">
definePageMeta({ middleware: "company", layout: "app" });
const question = ref("今個月收入同支出係幾多？");
const answer = ref("");
const notice = ref("");
const loading = ref(false);

async function ask() {
  loading.value = true;
  notice.value = "";
  try {
    const result = await $fetch<{ answer: string }>("/api/assistant", { method: "POST", body: { question: question.value } });
    answer.value = result.answer;
  } catch (error: any) {
    notice.value = error?.data?.statusMessage || "助手暫時未能回答";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div>
    <h1 class="font-serif text-4xl">問答助手</h1>
    <p class="mt-3 text-muted-foreground">可以問今個月收入、未收發票、銀行對賬同下一個法定限期。數字會先由系統查出，助手只負責解釋。呢度唔提供稅務意見。</p>
    <form class="card mt-6 grid gap-4 p-5" @submit.prevent="ask">
      <textarea v-model="question" class="field min-h-28" />
      <button class="btn btn-primary" :disabled="loading">{{ loading ? "整理緊…" : "提問" }}</button>
      <p v-if="notice" class="text-danger">{{ notice }}</p>
    </form>
    <section v-if="answer" class="card mt-4 whitespace-pre-wrap p-5">{{ answer }}</section>
  </div>
</template>
