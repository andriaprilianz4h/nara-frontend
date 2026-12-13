<script setup lang="ts">
defineProps<{ label: string }>()
const value = defineModel<string>()
</script>

<template>
  <label class="grid gap-2 font-semibold">
    {{ label }}
    <input v-model="value" v-bind="$attrs" class="border rounded-xl p-3" autocomplete="off">
  </label>
</template>

<script lang="ts">
export default { inheritAttrs: false }
</script>
