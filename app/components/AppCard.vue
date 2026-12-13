<script setup lang="ts">
defineProps<{ tone: 'mint' | 'lavender' | 'sky' }>()
</script>

<template>
  <button type="button" class="tile" :class="'bg-' + tone"><slot /></button>
</template>