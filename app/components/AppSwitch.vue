<script setup lang="ts">
import type { FieldProps, FieldEvents } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
const props = defineProps<FieldProps>()
const model = defineModel<boolean>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <input v-bind="control" v-model="model" type="checkbox" role="switch" class="nf-check"
      :aria-readonly="readonly" @click="readonly && $event.preventDefault()" v-on="events">
  </AppFormField>
</template>