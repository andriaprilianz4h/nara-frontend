<script setup lang="ts">
import type { FieldProps, FieldEvents, Option } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
const props = defineProps<FieldProps & { options: Option[] }>()
const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
const query = ref('')
const open = ref(false)
const index = ref(-1)
watch(() => [props.disabled, props.loading, props.readonly], () => { open.value = false })
const matches = computed(() => props.options.filter(o => !o.disabled && o.label.toLowerCase().includes(query.value.toLowerCase())))
const selected = computed(() => props.options.find(o => o.value === model.value)?.label ?? '')
function start() {
  if (props.readonly || props.disabled || props.loading) return
  open.value = true
  query.value = ''
  index.value = -1
}
function choose(option?: Option) {
  if (!option || !open.value || props.readonly || props.disabled || props.loading) return
  model.value = option.value
  open.value = false
  emit('change', new Event('change'))
}
function key(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
  if (event.key === 'Enter' && open.value) {
    event.preventDefault()
    choose(matches.value[index.value])
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) start()
    const last = matches.value.length - 1
    index.value = event.key === 'ArrowDown' ? Math.min(index.value + 1, last) : Math.max(index.value - 1, 0)
    const id = (event.target as HTMLInputElement).id
    nextTick(() => document.getElementById(id + '-' + index.value)?.scrollIntoView({ block: 'nearest' }))
  }
}
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <div class="nf-search">
      <input v-bind="control" role="combobox" aria-autocomplete="list" :aria-expanded="open"
        :aria-controls="control.id + '-list'" :aria-activedescendant="open && index >= 0 ? control.id + '-' + index : undefined"
        class="nf-control" :value="open ? query : selected" :name="undefined"
      @input="query = ($event.target as HTMLInputElement).value; open = true; index = matches.length ? 0 : -1"
        @focus="events.focus($event)" @click="!open && start()" @keydown="key"
      @blur="open = false; events.blur($event)">
      <input type="hidden" :name="name" :value="model" :disabled="control.disabled">
      <div v-show="open" :id="control.id + '-list'" role="listbox" class="nf-list">
        <div v-for="(option, i) in matches" :id="control.id + '-' + i" :key="option.value"
          role="option" :aria-selected="index === i" @mousedown.prevent @click="choose(option)">
          {{ option.label }}
        </div>
        <div v-if="!matches.length">Pilihan tidak ditemukan.</div>
      </div>
    </div>
  </AppFormField>
</template>
