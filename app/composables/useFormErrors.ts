export function useFormErrors() {
  const errors = ref<Record<string, string>>({})
  const message = ref('')
  function clear(name?: string) {
    if (name) delete errors.value[name]
    else {
      errors.value = {}
      message.value = ''
    }
  }
  function setIssues(issues: readonly { path: readonly PropertyKey[], message: string }[]) {
    clear()
    for (const issue of issues) {
      if (issue.path.length) errors.value[issue.path.join('.')] ??= issue.message
      else message.value ||= issue.message
    }
  }
  return { errors, message, clear, setIssues }
}