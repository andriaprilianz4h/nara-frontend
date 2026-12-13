<script setup lang="ts">
const dialog = ref<HTMLDialogElement>()
const label = useId()
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const initialFocus = ref<HTMLElement>()
function restoreFocus() {
  if (initialFocus.value?.isConnected) requestAnimationFrame(() => initialFocus.value?.focus())
}
function onDialogKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    dialog.value?.close()
  }
  if (event.key !== 'Tab' || !dialog.value) return
  const items = [...dialog.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]'
  )]
  if (!items.length) return
  const first = items[0]!
  const last = items.at(-1)!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
function open() {
  if (!dialog.value || dialog.value.open) return
  initialFocus.value = document.activeElement as HTMLElement
  dialog.value.showModal()
  requestAnimationFrame(() => dialog.value?.querySelector<HTMLElement>(
    'button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]'
  )?.focus())
}
defineExpose({ open, close: () => dialog.value?.close() })
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="label" @close="restoreFocus(); emit('close')" @keydown="onDialogKey">
    <slot name="image" />
    <h2 :id="label">{{ title }}</h2>
    <slot />
    <div class="nf-modal-actions">
      <slot name="actions"><AppButton @click="dialog?.close()">Tutup</AppButton></slot>
    </div>
  </dialog>
</template>
