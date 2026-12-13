import { parseApiError } from '~/lib/apiErrors'

export function useApiValidation() {
  const form = useFormErrors()
  function apply(error: unknown) {
    const result = parseApiError(error)
    form.errors.value = result.fields
    form.message.value = result.message
  }
  return { ...form, apply }
}