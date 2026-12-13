<script setup lang="ts">
defineProps<{ items: { question: string, answer: string }[] }>()
</script>

<template>
  <details v-for="item in items" :key="item.question">
    <summary>{{ item.question }}</summary>
    <p>{{ item.answer }}</p>
  </details>
</template>