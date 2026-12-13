<script setup lang="ts">
defineProps<{
  title: string, detail: string, heading: string, message: string, to: string,
  tone: 'mint' | 'lavender' | 'sky', pose: 1 | 2 | 3
}>()
const modal = useTemplateRef('modal')
</script>

<template>
  <AppCard :tone="tone" @click="modal?.open()">
    <b>{{ title }}</b>
    <span>{{ detail }}</span>
    <i><AppIcon name="ChevronRight" /></i>
    <NaruMascot :pose="pose" />
  </AppCard>
  <AppModal ref="modal" :title="heading">
    <template #image><NaruMascot :pose="pose" /></template>
    <p>{{ message }}</p>
    <NuxtLink :to="to" class="block underline mb-5">{{ title }}</NuxtLink>
  </AppModal>
</template>