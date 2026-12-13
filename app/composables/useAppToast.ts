export function useAppToast() {
  const toast = useState<{ message: string, tone: 'success' | 'error' } | null>('app-toast', () => null)
  function show(message: string, tone: 'success' | 'error' = 'success') {
    toast.value = { message, tone }
  }
  return { toast, show, dismiss: () => { toast.value = null } }
}