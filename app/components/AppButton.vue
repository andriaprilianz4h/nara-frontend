<script setup lang="ts">
defineProps<{ to?: string, secondary?: boolean, type?: 'button' | 'submit' }>()
</script>

<template>
  <NuxtLink v-if="to" :to="to" class="btn" :class="{ secondary }"><slot /></NuxtLink>
  <button v-else :type="type ?? 'button'" class="btn" :class="{ secondary }"><slot /></button>
</template>
