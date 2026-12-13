<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
defineProps<{ title: string, detail: string, to: string }>()
</script>

<template>
  <NuxtLink :to="to" class="choice">
    <span class="symbol"><slot /></span>
    <span><strong class="block text-lg">{{ title }}</strong>{{ detail }}</span>
    <ChevronRight class="ml-auto shrink-0" :size="20" />
  </NuxtLink>
</template>
