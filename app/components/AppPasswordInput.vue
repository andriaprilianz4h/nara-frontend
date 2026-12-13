<script setup lang="ts">
import type { FieldProps, FieldEvents } from '~/lib/fields'
import { fieldEvents } from '~/lib/fields'
import { Eye, EyeOff } from '@lucide/vue'
const props = defineProps<FieldProps & { checklist?: boolean, match?: string }>()
const model = defineModel<string>()
const emit = defineEmits<FieldEvents>()
const events = fieldEvents(emit)
const visible = ref(false)
const caps = ref(false)
watch(() => [props.disabled, props.loading, props.readonly], () => {
  visible.value = false
  caps.value = false
})
const count = computed(() => Array.from(model.value ?? '').length)
function onKey(event: KeyboardEvent) {
  caps.value = event.getModifierState('CapsLock')
}
</script>

<template>
  <AppFormField v-bind="props"  v-slot="{ control }">
    <div class="nf-stack">
      <div class="nf-password">
        <input v-bind="control" v-model="model" class="nf-control" :type="visible ? 'text' : 'password'"
          :autocomplete="autocomplete ?? 'current-password'" v-on="events"
          @keydown="onKey" @keyup="onKey" @blur="caps = false">
        <button type="button" :aria-label="visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
          :aria-controls="control.id" :disabled="control.disabled" @click="visible = !visible">
          <component :is="visible ? EyeOff : Eye" :size="20" aria-hidden="true" />
        </button>
      </div>
      <small v-if="caps" role="status">Caps Lock aktif</small>
      <small v-if="checklist" aria-live="polite">{{ count >= 15 && count <= 128 ? '✓ Sesuai' : 'Belum sesuai' }} · 15–128 karakter</small>
      <small v-if="match !== undefined && model" role="status">{{ match === model ? '✓ Kata sandi cocok' : 'Konfirmasi kata sandi belum sesuai.' }}</small>
    </div>
  </AppFormField>
</template>
