<script setup lang="ts">
defineProps<{ title?: string, confirmLabel?: string }>()
const emit = defineEmits<{ confirm: [], cancel: [] }>()
const modal = useTemplateRef('modal')
const message = ref('')
let resolve: ((value: boolean) => void) | undefined
function finish(value: boolean) {
  if (!resolve) return
  resolve(value)
  resolve = undefined
  modal.value?.close()
  if (value) emit('confirm')
  else emit('cancel')
}
function ask(text: string) {
  if (resolve || !modal.value) return Promise.resolve(false)
  message.value = text
  modal.value.open()
  return new Promise<boolean>(done => { resolve = done })
}
onBeforeUnmount(() => resolve?.(false))
defineExpose({ ask })
</script>

<template>
  <AppModal ref="modal" :title="title || 'Lanjutkan tindakan?'" @close="finish(false)">
    <p>{{ message }}</p>
    <template #actions>
      <div class="flex flex-wrap gap-3">
        <AppButton secondary @click="finish(false)">Batal</AppButton>
        <AppButton @click="finish(true)">{{ confirmLabel || 'Lanjutkan' }}</AppButton>
      </div>
    </template>
  </AppModal>
</template>