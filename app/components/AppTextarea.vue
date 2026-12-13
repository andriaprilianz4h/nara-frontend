<script setup lang="ts">
import type { FieldProps, FieldEvents } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
const props = defineProps<FieldProps & { rows?: number }>()
const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <textarea v-bind="control" v-model="model" class="nf-control" :rows="rows ?? 4" v-on="events" />
  </AppFormField>
</template>