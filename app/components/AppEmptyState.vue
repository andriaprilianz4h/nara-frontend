<script setup lang="ts">
defineProps<{ title?: string, description?: string }>()

</script>

<template>
  <div class="nf-state" role="status">
    <NaruMascot :pose="4" class="w-20 mx-auto" />
    <strong>{{ title ?? 'Belum ada data' }}</strong>
    <div>{{ description }}</div>
    <slot></slot>
  </div>
</template>