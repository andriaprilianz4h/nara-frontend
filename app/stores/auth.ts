import { defineStore } from 'pinia'
import type { AccountProfile } from '~/composables/useApi'

function responseStatus(error: unknown) {
  const response = error as { status?: number, statusCode?: number }
  return response?.status ?? response?.statusCode
}

export const useAuth = defineStore('auth', () => {
  const api = useApi()
  const user = ref<AccountProfile | null>(null)
  const status = ref<'unknown' | 'loading' | 'authenticated' | 'guest' | 'offline'>('unknown')
  const permissions = ref<string[]>([])
  const checking = computed(() => status.value === 'unknown' || status.value === 'loading')
  let profileRequest: Promise<AccountProfile | null> | undefined
  let portalRequest: Promise<void> | undefined
  let logoutRequest: Promise<void> | undefined
  let generation = 0

  function refresh() {
    if (logoutRequest) return Promise.resolve(null)
    if (profileRequest) return profileRequest
    if (!user.value) status.value = 'loading'
    const request = generation
    profileRequest = api.me().then(profile => {
      if (request !== generation) return null
      if (user.value?.public_id !== profile.public_id) permissions.value = []
      user.value = profile
      status.value = 'authenticated'
      return profile
    }).catch(error => {
      if (request === generation) {
        clear()
        if (![401, 403].includes(responseStatus(error) ?? 0)) status.value = 'offline'
      }
      return null
    }).finally(() => { if (request === generation) profileRequest = undefined })
    return profileRequest
  }

  function refreshPortal() {
    if (portalRequest) return portalRequest
    const request = generation
    portalRequest = refresh().then(async profile => {
      if (!profile || request !== generation) return
      try {
        const { data } = await api.permissions()
        if (request === generation && user.value?.public_id === profile.public_id) {
          permissions.value = Array.isArray(data) ? data.filter((item): item is string => typeof item === 'string') : []
        }
      } catch (error) {
        if (request === generation) {
          permissions.value = []
          if (responseStatus(error) === 401) clear()
        }
      }
    }).finally(() => { if (request === generation) portalRequest = undefined })
    return portalRequest
  }

  function clear() {
    generation++
    profileRequest = undefined
    portalRequest = undefined
    permissions.value = []
    user.value = null
    status.value = 'guest'
  }

  function logout() {
    if (logoutRequest) return logoutRequest
    logoutRequest = api.csrf().then(() => api.logout()).catch(error => {
      if (responseStatus(error) !== 401) throw error
    }).then(clear).finally(() => { logoutRequest = undefined })
    return logoutRequest
  }

  return { user, status, permissions, checking, refresh, refreshPortal, clear, logout }
})
