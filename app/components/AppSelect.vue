<script setup lang="ts">
import type { FieldProps, FieldEvents, Option } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
const props = defineProps<FieldProps & { options: Option[] }>()
const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <select v-bind="control" v-model="model" class="nf-control" :disabled="control.disabled || readonly" v-on="events">
      <option value="" disabled>{{ placeholder ?? 'Pilih salah satu' }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
        {{ option.label }}
      </option>
    </select>
  </AppFormField>
</template>