import type { Component } from 'vue'

export interface FieldProps {
  label: string
  name?: string
  id?: string
  placeholder?: string
  description?: string
  required?: boolean
  disabled?: boolean
  readonly?: boolean
  loading?: boolean
  error?: string
  success?: string
  hint?: string
  size?: 'comfortable' | 'compact'
  leadingIcon?: Component
  trailingIcon?: Component
  autocomplete?: string
}
export type Option = { label: string, value: string, disabled?: boolean }
export type FieldEvents = { focus: [event: FocusEvent], blur: [event: FocusEvent], change: [event: Event] }
export function fieldEvents(emit: {
  (type: 'focus', event: FocusEvent): void
  (type: 'blur', event: FocusEvent): void
  (type: 'change', event: Event): void
}) {
  return {
    focus: (event: FocusEvent) => emit('focus', event),
    blur: (event: FocusEvent) => emit('blur', event),
    change: (event: Event) => emit('change', event)
  }
}
