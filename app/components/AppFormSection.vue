<script setup lang="ts">
defineProps<{ title: string, description?: string, size?: 'comfortable' | 'compact' }>()
</script>

<template>
  <fieldset class="nf-section" :data-size="size">
    <legend>{{ title }}</legend>
    <p v-if="description">{{ description }}</p>
    <div class="nf-grid"><slot /></div>
  </fieldset>
</template>