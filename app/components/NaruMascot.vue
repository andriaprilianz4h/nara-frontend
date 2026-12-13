<script setup lang="ts">
defineProps<{ pose: 0 | 1 | 2 | 3 | 4 | 5, alt?: string }>()
</script>

<template>
  <img :src="'/naru-' + pose + '.png'" :alt="alt ?? ''" width="512" height="512">
</template>