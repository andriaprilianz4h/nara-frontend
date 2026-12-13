<script setup lang="ts">
defineProps<{ rows?: number }>()
</script>

<template>
  <div class="nf-stack" aria-hidden="true"><span v-for="i in rows ?? 3" :key="i" class="nf-skeleton" /></div>
</template>