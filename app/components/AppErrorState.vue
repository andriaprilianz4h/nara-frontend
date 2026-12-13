<script setup lang="ts">
defineProps<{ title?: string, description?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="nf-state" role="alert">
    <NaruMascot :pose="2" class="w-20 mx-auto" />
    <strong>{{ title ?? 'Data belum bisa dimuat' }}</strong>
    <div>{{ description }}</div>
    <slot><AppButton secondary @click="$emit('retry')">Coba lagi</AppButton></slot>
  </div>
</template>