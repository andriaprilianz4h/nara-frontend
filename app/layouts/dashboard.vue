<script setup lang="ts">
import { parseApiError } from '~/lib/apiErrors'
import { dashboardNavigation, type DashboardLink } from '~/lib/dashboardNavigation'

const auth = useAuth()
const api = useApi()
const route = useRoute()
const router = useRouter()
const drawer = useTemplateRef('drawer')
const links = ref<DashboardLink[]>([])
const permissions = shallowRef(new Set<string>())
const status = ref<'loading' | 'ready' | 'error'>('loading')
const message = ref('')
const logoutError = ref('')
const leaving = ref(false)
let generation = 0

function clearAccess() {
  links.value = []
  permissions.value = new Set()
}

async function load() {
  if (leaving.value) return
  const request = ++generation
  const isCurrent = () => request === generation
  clearAccess()
  status.value = 'loading'
  message.value = ''
  try {
    const profile = await api.me()
    if (!isCurrent()) return
    auth.user = profile
    auth.status = 'authenticated'
    const [allowed, menu] = await Promise.all([api.permissions(), api.navigation()])
    if (!isCurrent()) return
    const result = dashboardNavigation(allowed.data, menu.data, name => router.hasRoute(name))
    permissions.value = result.permissions
    links.value = result.links
    status.value = 'ready'
  } catch (error) {
    if (!isCurrent()) return
    if ((error as { status?: number }).status === 401) {
      auth.clear()
      await router.replace({ path: '/login', query: { next: route.path } })
      return
    }
    message.value = parseApiError(error).message
    status.value = 'error'
  }
}

async function logout() {
  if (leaving.value) return
  leaving.value = true
  ++generation
  clearAccess()
  logoutError.value = ''
  try {
    await auth.logout()
    await router.replace('/login')
  } catch (error) {
    logoutError.value = parseApiError(error).message
    status.value = 'error'
  } finally {
    leaving.value = false
  }
}

const canView = computed(() => permissions.value.has(route.name === 'akun' ? 'account.self' : 'dashboard.view'))
watch(() => route.path, () => { drawer.value?.close(); void load() })
onMounted(() => {
  void load()
  window.addEventListener('focus', load)
})
onBeforeUnmount(() => {
  ++generation
  window.removeEventListener('focus', load)
})
</script>

<template>
  <div class="dashboard-shell">
    <header class="dashboard-header">
      <AppLogo />
      <AppButton secondary class="dashboard-toggle" @click="drawer?.open()">Buka menu</AppButton>
      <div v-if="auth.user" class="dashboard-identity">
        <strong>{{ auth.user.display_name }}</strong>
        <span>{{ auth.user.school.name }}</span>
      </div>
      <AppButton secondary :disabled="leaving" @click="logout">{{ leaving ? 'Keluar…' : 'Keluar' }}</AppButton>
    </header>
    <aside class="dashboard-sidebar">
      <nav aria-label="Navigasi dashboard"><DashboardMenu :links="links" /></nav>
      <p v-if="status === 'ready' && !links.length">Belum ada menu yang tersedia.</p>
    </aside>
    <AppModal ref="drawer" title="Menu dashboard">
      <nav aria-label="Navigasi dashboard seluler"><DashboardMenu :links="links" @select="drawer?.close()" /></nav>
      <p v-if="status === 'ready' && !links.length">Belum ada menu yang tersedia.</p>
    </AppModal>
    <main class="dashboard-main">
      <AppAlert v-if="logoutError" role="alert">{{ logoutError }}</AppAlert>
      <AppAlert v-if="status === 'loading' || leaving"><AppLoading /> Memeriksa akses akun…</AppAlert>
      <AppErrorState v-else-if="status === 'error'" :description="message || logoutError" @retry="load" />
      <slot v-else-if="canView" />
      <AppAlert v-else role="alert">Kamu belum memiliki izin untuk membuka halaman ini.</AppAlert>
    </main>
  </div>
</template>

<style>
.dashboard-shell { display: grid; grid-template-columns: 245px minmax(0, 1fr); grid-template-rows: auto 1fr; min-height: 100vh; }
.dashboard-header { grid-column: 1 / -1; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; padding: 16px clamp(16px, 4vw, 48px); border-bottom: 1px solid #cddeda; }
.dashboard-identity { display: grid; margin-left: auto; overflow-wrap: anywhere; }
.dashboard-sidebar { padding: 20px; background: white; border-inline-end: 1px solid #cddeda; }
.dashboard-main { min-width: 0; padding: clamp(16px, 4vw, 48px); }
.dashboard-header .dashboard-toggle { display: none; }
.dashboard-shell nav { display: block; position: static; width: auto; padding: 0; }
.dashboard-header .btn { margin-left: 0; }
.dashboard-menu { display: grid; list-style: none; gap: 4px; padding: 0; margin: 0 0 12px; }
.dashboard-menu li { padding: 0; }
.dashboard-menu ul { padding-inline-start: 14px; }
.dashboard-menu a, .dashboard-menu strong { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 12px; border-radius: var(--radius-button); overflow-wrap: anywhere; }
.dashboard-menu a[aria-current="page"], .dashboard-menu a:hover { background: var(--color-mint); }
.dashboard-welcome { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: var(--color-mint); padding: clamp(16px, 4vw, 40px); border-radius: var(--radius-card); overflow-wrap: anywhere; }
.dashboard-welcome h1 { margin-top: 0; font-size: clamp(30px, 5vw, 52px); }
.dashboard-welcome img { width: min(25%, 150px); height: auto; }
@media (max-width: 800px) {
  .dashboard-shell { grid-template-columns: minmax(0, 1fr); }
  .dashboard-sidebar { display: none; }
  .dashboard-header .dashboard-toggle { display: inline-flex; }
  .dashboard-identity { order: 1; flex-basis: 100%; }
}
</style>
