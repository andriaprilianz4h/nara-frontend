<script setup lang="ts">
defineProps<{ steps: string[], disabled?: boolean }>()
const step = defineModel<number>({ default: 0 })
const emit = defineEmits<{ change: [step: number] }>()
function choose(index: number) {
  step.value = index
  emit('change', index)
}
</script>

<template>
  <ol class="nf-steps" aria-label="Tahapan">
    <li v-for="(title, i) in steps" :key="i">
      <button type="button" :disabled="disabled" :aria-current="step === i ? 'step' : undefined" @click="choose(i)">
        {{ i + 1 }}. {{ title }}
      </button>
    </li>
  </ol>
</template>