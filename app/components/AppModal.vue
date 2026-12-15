<script setup lang="ts">
const dialog = ref<HTMLDialogElement>()
const label = useId()
defineProps<{ title: string, insetScroll?: boolean }>()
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
  <dialog ref="dialog"
  :class="{ 'inset-scroll': insetScroll }"
  :aria-labelledby="label"
  @close="restoreFocus(); emit('close')"
  @keydown="onDialogKey">
    <div class="app-modal-content" :class="{ 'modal-scroll': insetScroll }">
      <slot name="image" />
      <h2 :id="label">{{ title }}</h2>
      <slot />
      <div class="nf-modal-actions">
        <slot name="actions"><AppButton @click="dialog?.close()">Tutup</AppButton></slot>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.app-modal-content:not(.modal-scroll) {
  display: contents;
}

dialog.inset-scroll {
  overflow: hidden;
}

.modal-scroll {
  box-sizing: border-box;
  max-height: min(90dvh, 780px);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding-right: 8px;
  scrollbar-width: thin;
  scrollbar-color: #a2c7bd transparent;
}

.modal-scroll::-webkit-scrollbar {
  width: 6px;
}

.modal-scroll::-webkit-scrollbar-track {
  background: transparent;
  margin-block: 20px;
}

.modal-scroll::-webkit-scrollbar-thumb {
  background: #a2c7bd;
  border-radius: 20px;
}

.modal-scroll::-webkit-scrollbar-thumb:hover {
  background: #76a99d;
}

.modal-scroll::-webkit-scrollbar-button {
  display: none;
}

@supports selector(::-webkit-scrollbar) {
  .modal-scroll {
    scrollbar-width: auto;
    scrollbar-color: auto;
  }
}
</style>
