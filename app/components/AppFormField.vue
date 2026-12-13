<script setup lang="ts">
import type { FieldProps } from '~/lib/fields'
const props = defineProps<FieldProps & { group?: boolean }>()
const auto = useId()
const id = computed(() => props.id || auto)
const control = computed(() => ({
  id: id.value, name: props.name, placeholder: props.placeholder,
  required: props.required, disabled: props.disabled || props.loading,
  readonly: props.readonly, autocomplete: props.autocomplete,
  'aria-invalid': Boolean(props.error),
  'aria-describedby': id.value + '-help',
  'aria-labelledby': id.value + '-label'
}))
</script>

<template>
  <div class="nf" :data-size="size" :aria-busy="loading" :data-invalid="!!error">
    <component :is="group ? 'span' : 'label'" :id="id + '-label'" :for="group ? undefined : id" class="nf-label">
      {{ label }} <span v-if="required" aria-hidden="true">*</span>
    </component>
    <div class="nf-line">
      <component :is="leadingIcon" v-if="leadingIcon" aria-hidden="true" :size="19" />
      <slot :control="control" />
      <AppLoading v-if="loading" />
      <component :is="trailingIcon" v-else-if="trailingIcon" aria-hidden="true" :size="19" />
    </div>
    <div :id="id + '-help'" class="nf-help">
      <div v-if="description">{{ description }}</div>
      <div v-if="hint">{{ hint }}</div>
      <div v-if="error" class="nf-error" role="alert">Periksa isian — {{ error }}</div>
      <div v-else-if="success" role="status" class="nf-ok">✓ {{ success }}</div>
    </div>
  </div>
</template>
