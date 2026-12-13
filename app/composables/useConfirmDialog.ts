export function useConfirmDialog() {
  const dialog = ref<{ ask: (message: string) => Promise<boolean> } | null>(null)
  function confirm(message: string) {
    return dialog.value?.ask(message) ?? Promise.resolve(false)
  }
  return { dialog, confirm }
}