type School = { public_id: string, name: string, code: string }
export type AccountProfile = {
  public_id: string
  username: string
  display_name: string
  roles: string[]
  school: { public_id: string, code: string, name: string }
}

export function useApi() {
  const baseURL = useRuntimeConfig().public.apiBase
  async function sessionRequest<T>(path: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: unknown) {
    const headers = new Headers({ accept: 'application/json' })
    if (import.meta.client && method !== 'GET') {
      const encoded = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='))
      if (encoded) headers.set('X-XSRF-TOKEN', decodeURIComponent(encoded.slice('XSRF-TOKEN='.length)))
    }
    return await $fetch<T>(path, {
      baseURL,
      method,
      body: body as Record<string, unknown> | undefined,
      credentials: 'same-origin',
      retry: 0,
      timeout: 10000,
      cache: 'no-store',
      redirect: 'error',
      headers: headers as HeadersInit,
      onRequest({ options }) {
        if (import.meta.server && !path.startsWith('/health')) options.credentials = 'omit'
      }
    })
  }
  async function apiRequest<T>(path: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: unknown) {
    return await sessionRequest<T>(path, method, body)
  }
  async function get<T>(path: '/health' | '/me' | '/school/profile') {
    const { data } = await $fetch<{ data: T }>(path, {
      baseURL, credentials: path === '/me' ? 'same-origin' : 'omit',
      headers: { accept: 'application/json' },
      retry: 0, timeout: 4000, cache: 'no-store', redirect: 'error'
    })
    return data
  }
  return {
    health: () => get<{ status: 'ok' }>('/health'),
    reportReferences: () => $fetch<{ data: unknown }>('/reports/references', {
      baseURL, credentials: 'omit', headers: { accept: 'application/json' },
      retry: 0, timeout: 10000, cache: 'no-store', redirect: 'error'
    }),
    anonymousReport: (payload: { category: string, reporter_type: string, narrative: string, location?: string, urgent: boolean, conflict: boolean }) =>
      $fetch<{ data: unknown }>('/anonymous/reports', {
        baseURL, method: 'POST', body: payload, credentials: 'omit',
        headers: { accept: 'application/json' }, retry: 0, timeout: 15000,
        cache: 'no-store', redirect: 'error'
      }),
    confidentialReport: (payload: { category: string, reporter_type: string, narrative: string, location?: string, urgent: boolean, conflict: boolean }) =>
      sessionRequest<{ data: unknown }>('/reports', 'POST', payload),
    anonymousTrack: (payload: { report_no: string, key: string }, signal?: AbortSignal) =>
      $fetch<{ data: unknown }>('/anonymous/track', {
        baseURL, method: 'POST', body: payload, credentials: 'omit', signal,
        headers: { accept: 'application/json' }, retry: 0, timeout: 10000,
        cache: 'no-store', redirect: 'error'
      }),
    educationCategories: () => $fetch<{ data: unknown }>('/education/categories', {
      baseURL, credentials: 'omit', headers: { accept: 'application/json' },
      retry: 0, timeout: 10000, cache: 'no-store', redirect: 'error'
    }),
    educationContents: (params: { category?: string, search?: string, page: number }, signal?: AbortSignal) =>
      $fetch<{ data: unknown, meta: unknown }>('/education', {
        baseURL, query: params, credentials: 'omit', signal,
        headers: { accept: 'application/json' }, retry: 0, timeout: 10000,
        cache: 'no-store', redirect: 'error'
      }),
    educationContent: (id: string) => $fetch<{ data: unknown }>('/education/' + encodeURIComponent(id), {
      baseURL, credentials: 'omit', headers: { accept: 'application/json' },
      retry: 0, timeout: 10000, cache: 'no-store', redirect: 'error'
    }),
    educationFaqs: () => $fetch<{ data: unknown }>('/faq', {
      baseURL, credentials: 'omit', headers: { accept: 'application/json' },
      retry: 0, timeout: 10000, cache: 'no-store', redirect: 'error'
    }),
    async csrf() {
      await $fetch('/sanctum/csrf-cookie', { credentials: 'same-origin', retry: 0, timeout: 10000, cache: 'no-store', redirect: 'error' })
    },
    permissions: () => sessionRequest<{ data: unknown }>('/me/permissions'),
    navigation: () => sessionRequest<{ data: unknown }>('/me/navigation'),
    studentDashboard: () => sessionRequest<{ data: unknown }>('/dashboards/student'),
    ownReports: (page: number) => sessionRequest<{ data: unknown }>('/me/reports?page=' + page),
    ownReport: (id: string) => sessionRequest<{ data: unknown }>('/me/reports/' + encodeURIComponent(id)),
    ownConsultations: () => sessionRequest<{ data: unknown }>('/me/consultations'),
    requestConsultation: (topic: string, requested_at: string) => sessionRequest<{ data: unknown }>('/consultations', 'POST', { topic, requested_at }),
    cancelConsultation: (id: string) => sessionRequest<{ data: unknown }>('/consultations/' + encodeURIComponent(id) + '/cancel', 'POST'),
    async login(username: string, password: string) {
      return await apiRequest<{ data: AccountProfile }>('/auth/login', 'POST', { username, password })
    },
    async logout() {
      await apiRequest('/auth/logout', 'POST')
    },
    async changePassword(current_password: string, password: string, password_confirmation: string) {
      const result = await apiRequest<{ message: string }>('/auth/password', 'PUT', {
        current_password, password, password_confirmation
      })
      if (result.message !== 'Kata sandi berhasil diubah.') throw new Error('Perubahan kata sandi belum terkonfirmasi.')
      return result
    },
    async school() {
      const data = await get<School>('/school/profile')
      if (![data?.name, data?.code, data?.public_id].every(v => typeof v === 'string' && v.trim())) {
        throw new Error('Profil sekolah belum tersedia')
      }
      return data.name.trim()
    },
    async me() {
      const data = await get<AccountProfile>('/me')
      if (typeof data?.public_id !== 'string' || !data.public_id || typeof data.username !== 'string'
        || typeof data.display_name !== 'string' || !Array.isArray(data.roles)
        || !data.roles.length || !data.roles.every(role => typeof role === 'string')
        || typeof data.school?.public_id !== 'string' || !data.school.public_id
        || typeof data.school.code !== 'string' || typeof data.school.name !== 'string' || !data.school.name) {
        throw new Error('Sesi tidak dapat diperiksa')
      }
      return data
    },
    async topics() {
      return await sessionRequest<{ data: Array<{ public_id: string, code: string, label: string }> }>('/counseling/topics')
    },
    async storyReadiness() {
      return await sessionRequest<{ data: unknown }>('/stories/readiness')
    },
    async stories(page = 1) {
      return await sessionRequest<{ data: Array<{ public_id: string, topic: string, created_at: string }> }>('/me/stories?page=' + page)
    },
    async story(id: string) {
      return await sessionRequest<{ data: { public_id: string, topic: string, body: string, created_at: string } }>('/stories/' + encodeURIComponent(id))
    },
    async createStory(body: { topic: string, body: string }) {
      return await sessionRequest<{ data: { public_id: string, topic: string } }>('/stories', 'POST', body)
    }
  }
}
