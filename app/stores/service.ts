import { defineStore } from 'pinia'

export const useService = defineStore('service', () => {
  const api = useApi()
  const reporting = String(useRuntimeConfig().public.reportingActive) === 'true'
  const school = ref('')
  const status = ref<'loading' | 'online' | 'offline'>('loading')
  async function check() {
    status.value = 'loading'
    const [health, profile] = await Promise.allSettled([api.health(), api.school()])
    school.value = profile.status === 'fulfilled' ? profile.value : ''
    status.value = health.status === 'fulfilled' && health.value?.status === 'ok' ? 'online' : 'offline'
  }
  return { status, school, reporting, check }
})