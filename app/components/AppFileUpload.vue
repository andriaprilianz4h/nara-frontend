<script setup lang="ts">
import type { FieldProps, FieldEvents } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
import { fileError } from '~/lib/validation'
const props = defineProps<FieldProps & {
  multiple?: boolean
  maxBytes?: number
  types?: string[]
  progress?: number[]
  fileErrors?: string[]
  preview?: boolean
  evidence?: boolean
}>()
const model = defineModel<File[]>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
const blocked = computed(() => props.disabled || props.loading || props.readonly)
const previews = ref<string[]>([])
const errors = computed(() => (model.value ?? []).map((file, i) =>
  props.fileErrors?.[i] || fileError(file, props.maxBytes, props.types)))
onMounted(() => {
  watchEffect(cleanup => {
    const files = model.value ?? []
    const urls = files.map((file, i) => props.preview && !errors.value[i] && /^image\/(png|jpeg|webp)$/.test(file.type)
      ? URL.createObjectURL(file) : '')
    previews.value = urls
    cleanup(() => urls.forEach(url => { if (url) URL.revokeObjectURL(url) }))
  })
})
function add(event: Event, files?: FileList | null) {
  if (blocked.value || !files?.length) return
  model.value = props.multiple ? [...model.value ?? [], ...Array.from(files)] : [files[0]!]
  emit('change', event)
}
function pick(event: Event) {
  const input = event.target as HTMLInputElement
  add(event, input.files)
  input.value = ''
}
function remove(i: number, event: Event) {
  if (blocked.value) return
  model.value = model.value?.filter((_, index) => index !== i)
  emit('change', event)
}
defineExpose({ errors })
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <div class="nf-stack">
      <div v-if="evidence">Bukti bersifat opsional. Jangan sertakan materi intim.</div>
      <div class="nf-drop" @dragover.prevent @drop.prevent="add($event, $event.dataTransfer?.files)">
        <span>Letakkan file di sini atau pilih dari perangkat.</span>
        <input v-bind="control" type="file" :required="!evidence && required && !model?.length" :multiple="multiple"
          :aria-invalid="!!error || errors.some(Boolean)"
          :aria-describedby="control['aria-describedby'] + ' ' + control.id + '-files'"
          :disabled="blocked" :accept="types?.join(',')" @focus="events.focus" @blur="events.blur" @change="pick">
      </div>
      <div :id="control.id + '-files'">
        <div v-for="(file, i) in model" :key="i" class="nf-file">
          <img v-if="previews[i]" :src="previews[i]" width="80" alt="Pratinjau file">
          <span>{{ file.name }}</span>
          <button type="button" :disabled="blocked" :aria-label="'Hapus ' + file.name" @click="remove(i, $event)">Hapus</button>
          <div v-if="errors[i]" role="alert" class="nf-error">{{ errors[i] }}</div>
          <progress v-else-if="progress?.[i] !== undefined" :aria-label="'Progres ' + file.name" :value="progress[i]" max="100" />
        </div>
      </div>
    </div>
  </AppFormField>
</template>
