import { defineStore } from 'pinia'
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { parseNavigation, type NavigationItem } from '~/lib/dashboardNavigation'

export const useNavigation = defineStore('navigation', () => {
  const auth = useAuth()
  const api = useApi()
  const items = ref<NavigationItem[]>([])
  const permissions = ref<string[]>([])
  const loading = ref(false)
  const error = ref('')
  const initialized = ref(false)
  const sessionKey = computed(() => {
    const user = auth.user
    return user ? JSON.stringify([user.school.public_id, user.public_id, [...user.roles].sort()]) : ''
  })
  let pending: Promise<void> | undefined
  let generation = 0

  function reset() {
    generation++
    pending = undefined
    items.value = []
    permissions.value = []
    loading.value = false
    error.value = ''
    initialized.value = false
  }

  watch(sessionKey, reset, { flush: 'sync' })

  function load() {
    if (!import.meta.client || !sessionKey.value) return Promise.resolve()
    if (pending) return pending
    if (initialized.value) return Promise.resolve()
    const request = ++generation
    items.value = []
    permissions.value = []
    loading.value = true
    error.value = ''
    pending = Promise.allSettled([api.navigation(), api.permissions()]).then(([menu, access]) => {
      if (request !== generation) return
      for (const result of [menu, access]) {
        if (result.status === 'rejected' && statusOf(result.reason) === 401) {
          auth.clear()
          return
        }
      }
      if (menu.status === 'rejected') throw menu.reason
      if (access.status === 'rejected') throw access.reason
      const parsed = parseNavigation(menu.value.data)
      permissions.value = z.array(z.string()).parse(access.value.data)
      items.value = parsed
      initialized.value = true
    }).catch(cause => {
      if (request === generation) error.value = parseApiError(cause).message
    }).finally(() => {
      if (request === generation) {
        loading.value = false
        pending = undefined
      }
    })
    return pending
  }

  return { items, permissions, loading, error, initialized, sessionKey, load, reset }
})

function statusOf(error: unknown) {
  const response = error as { status?: number, statusCode?: number } | undefined
  return response?.status ?? response?.statusCode
}