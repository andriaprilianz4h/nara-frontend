<script setup lang="ts">
import type { FieldProps, FieldEvents, Option } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
const props = defineProps<FieldProps & { options: Option[] }>()
const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
</script>

<template>
  <AppFormField v-bind="props" group v-slot="{ control }">
    <div role="radiogroup" :aria-labelledby="control['aria-labelledby']" :aria-required="required" class="nf-stack">
      <label v-for="(option, i) in options" :key="option.value" class="nf-choice">
        <input v-bind="control" v-model="model" type="radio" :value="option.value"
          :id="control.id + '-' + i" :name="name || control.id" :aria-labelledby="undefined"
          :disabled="control.disabled || readonly || option.disabled" v-on="events">
        {{ option.label }}
      </label>
    </div>
  </AppFormField>
</template>