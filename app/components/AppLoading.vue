<script setup lang="ts">
defineProps<{ label?: string }>()
</script>

<template>
  <span class="nf-loading" role="status"><span class="sr-only">{{ label || 'Memuat…' }}</span></span>
</template>