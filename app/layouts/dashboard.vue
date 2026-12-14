<script setup lang="ts">
import { parseApiError } from '~/lib/apiErrors'
import { Menu, PanelLeft, School } from '@lucide/vue'

const auth = useAuth()
const student = computed(() => auth.user?.roles.includes('STUDENT'))
const api = useApi()
const navigation = useNavigation()
const route = useRoute()
const router = useRouter()
const drawer = useTemplateRef('drawer')
const collapsed = ref(false)
const checking = ref(true)
const profileError = ref('')
const logoutError = ref('')
const leaving = ref(false)
let profileRequest: Promise<void> | undefined
let disposed = false

function checkProfile() {
  if (leaving.value || disposed) return
  if (profileRequest) return profileRequest
  const previous = navigation.sessionKey
  profileRequest = api.me().then(profile => {
    if (disposed || leaving.value || previous !== navigation.sessionKey) return
    profileError.value = ''
    auth.user = profile
    auth.status = 'authenticated'
    if (!navigation.error) void navigation.load()
  }).catch(cause => {
    if (disposed || leaving.value || previous !== navigation.sessionKey) return
    navigation.reset()
    if ((cause as { status?: number }).status === 401) {
      if (auth.status === 'guest') void router.replace({ path: '/login', query: { next: route.path } })
      else auth.clear()
    } else profileError.value = parseApiError(cause).message
  }).finally(() => {
    checking.value = false
    profileRequest = undefined
  })
  return profileRequest
}

function retry() {
  if (profileError.value) {
    checking.value = true
    return checkProfile()
  }
  logoutError.value = ''
  return navigation.load()
}

async function logout() {
  if (leaving.value) return
  leaving.value = true
  navigation.reset()
  logoutError.value = ''
  try {
    await auth.logout()
    await router.replace('/login')
  } catch (cause) {
    logoutError.value = parseApiError(cause).message
  } finally {
    leaving.value = false
  }
}

const loading = computed(() => checking.value || navigation.loading || leaving.value)
const error = computed(() => profileError.value || navigation.error || logoutError.value)
const canView = computed(() => navigation.permissions.includes(route.name === 'akun' ? 'account.self' : 'dashboard.view'))
const items = computed(() => loading.value || error.value ? [] : navigation.items)
const initials = computed(() => auth.user?.display_name.trim().split(/\s+/).slice(0, 2)
  .map(word => word[0]).join('').toLocaleUpperCase('id-ID') || '')

watch(() => route.path, () => drawer.value?.close())
watch(() => auth.status, status => {
  if (status === 'guest' && !leaving.value) {
    void router.replace({ path: '/login', query: { next: route.path } })
  }
})
watch(() => navigation.sessionKey, key => {
  if (key && !leaving.value) void navigation.load()
})
onMounted(() => {
  void checkProfile()
  window.addEventListener('focus', checkProfile)
})
onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('focus', checkProfile)
})
</script>

<template>
  <div class="dashboard-shell" :class="{ 'sidebar-collapsed': collapsed, 'student-shell': student }">
    <header class="dashboard-header">
      <AppLogo />
      <button class="dashboard-collapse" type="button" :aria-expanded="!collapsed" aria-controls="dashboard-sidebar"
        :aria-label="collapsed ? 'Tampilkan sidebar' : 'Ciutkan sidebar'" @click="collapsed = !collapsed"><PanelLeft /></button>
      <span v-if="auth.user" class="dashboard-school"><School :size="20" aria-hidden="true" />{{ auth.user.school.name }}</span>
      <button type="button" class="dashboard-toggle" aria-label="Buka menu" aria-haspopup="dialog"
        :title="auth.user?.display_name" @click="drawer?.open()">
        <span v-if="initials" aria-hidden="true">{{ initials }}</span>
        <Menu v-else :size="21" aria-hidden="true" />
      </button>
      <div v-if="auth.user && !student" class="dashboard-identity">
        <strong>{{ auth.user.display_name }}</strong>
      </div>
      <button v-if="student" class="dashboard-identity" aria-haspopup="dialog" @click="drawer?.open()">{{ auth.user?.display_name }}</button>
      <AppButton v-else secondary :disabled="leaving" @click="logout">{{ leaving ? 'Keluar…' : 'Keluar' }}</AppButton>
    </header>
    <aside id="dashboard-sidebar" class="dashboard-sidebar">
      <nav aria-label="Navigasi dashboard" :aria-busy="loading">
        <AppSkeleton v-if="loading" :rows="4" />
        <DashboardMenu v-else-if="items.length" :items="items" />
        <p v-else-if="navigation.initialized && !error">Belum ada menu yang tersedia.</p>
      </nav>
    </aside>
    <AppModal ref="drawer" class="dashboard-drawer" title="Menu dashboard">
      <nav aria-label="Navigasi dashboard seluler" :aria-busy="loading">
        <AppSkeleton v-if="loading" :rows="4" />
        <AppErrorState v-else-if="error" :description="error" @retry="retry" />
        <DashboardMenu v-else-if="items.length" :items="items" @select="drawer?.close()" />
        <p v-else-if="navigation.initialized">Belum ada menu yang tersedia.</p>
      </nav>
      <AppButton v-if="student" secondary :disabled="leaving" @click="drawer?.close(); logout()">Keluar</AppButton>
    </AppModal>
    <main class="dashboard-main">
      <AppAlert v-if="loading"><AppLoading /> Memeriksa akses akun…</AppAlert>
      <AppErrorState v-else-if="error" :description="error" @retry="retry" />
      <slot v-else-if="canView" />
      <AppAlert v-else role="alert">Kamu belum memiliki izin untuk membuka halaman ini.</AppAlert>
    </main>
    <DashboardBottomNav :items="items" />
  </div>
</template>

<style>
.dashboard-shell { display: grid; grid-template-columns: 245px minmax(0, 1fr); grid-template-rows: auto 1fr; min-height: 100vh; }
.dashboard-header { grid-column: 1 / -1; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; padding: 16px clamp(16px, 4vw, 48px); border-bottom: 1px solid #cddeda; }
.dashboard-identity { overflow-wrap: anywhere; }
.dashboard-school { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 12px; font-weight: 800; }
.dashboard-sidebar { padding: 14px 20px; }
.dashboard-main { min-width: 0; padding: clamp(16px, 4vw, 48px); }
.dashboard-header .dashboard-toggle { display: none; }
.dashboard-shell.sidebar-collapsed { grid-template-columns: minmax(0, 1fr); }
.sidebar-collapsed .dashboard-sidebar { display: none; }
.dashboard-shell nav { display: block; position: static; width: auto; padding: 0; }
.dashboard-header .btn { margin-left: 0; }
.dashboard-menu { display: grid; list-style: none; gap: 4px; padding: 0; margin: 0 0 12px; }
.dashboard-menu li { padding: 0; }
.dashboard-menu ul { padding-inline-start: 14px; }
.dashboard-menu-row { display: flex; border-radius: var(--radius-button); }
.dashboard-menu a, .dashboard-menu button, .dashboard-menu-unavailable { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 12px; border-radius: var(--radius-button); overflow-wrap: anywhere; text-align: start; }
.dashboard-menu a, .dashboard-menu-row > :first-child { flex: 1; min-width: 0; }
.dashboard-menu svg { flex-shrink: 0; }
.dashboard-menu small { display: block; }
.dashboard-menu .active-parent { background: var(--color-mint); }
.dashboard-menu a[aria-current="page"] { background: var(--color-primary); color: white; }
.dashboard-menu a:not([aria-current="page"]):hover { background: var(--color-mint); }
.dashboard-menu button[aria-expanded="true"] .menu-chevron { transform: rotate(180deg); }
.dashboard-menu .menu-chevron { margin-inline-start: auto; }
.dashboard-welcome { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: var(--color-mint); padding: clamp(16px, 4vw, 40px); border-radius: var(--radius-card); overflow-wrap: anywhere; }
.dashboard-welcome h1 { margin-top: 0; font-size: clamp(30px, 5vw, 52px); }
.dashboard-welcome img { width: min(25%, 150px); height: auto; }
@media (max-width: 800px) {
  .dashboard-shell { grid-template-columns: minmax(0, 1fr); }
  .dashboard-sidebar { display: none; }
  .dashboard-header .dashboard-toggle { display: inline-grid; place-items: center; width: 48px; height: 48px; margin-inline-start: auto; border-radius: 50%; background: var(--color-mint); }
  .dashboard-header .dashboard-collapse { display: none; }
  .dashboard-identity, .dashboard-school { display: none; }
  .dashboard-main { padding-bottom: calc(88px + env(safe-area-inset-bottom)); }
  .dashboard-drawer { position: fixed; inset: auto 0 0; margin: 0; width: 100%; max-width: none; max-height: 80dvh; overflow-y: auto; border-radius: var(--radius-card) var(--radius-card) 0 0; padding: 20px 20px calc(16px + env(safe-area-inset-bottom)); }
}
.dashboard-collapse { padding:10px }
.student-shell .dashboard-header { min-height:96px; padding:12px 4%; border-color:#e4eae6 }
.student-shell .dashboard-toggle { display:grid; place-items:center; width:42px; height:42px; border-radius:50%; background:var(--color-mint) }
.student-shell .dashboard-main { padding:32px 4vw 48px 40px }
.student-shell .dashboard-sidebar { padding:14px 0 14px 3vw }
.student-shell .dashboard-menu { gap:6px }
.student-shell .dashboard-menu-row > * { border-radius:14px; min-height:50px }
.student-shell .dashboard-menu-unavailable { font-size:16px; font-weight:800; line-height:1.2 }
.student-shell .dashboard-menu-unavailable small { font-weight:550; font-size:11px }
.student-shell .personal-group button { text-transform:uppercase; font-weight:650; letter-spacing:.14em; font-size:12px }
.student-shell .personal-group button > svg:first-child { display:none }
.student-shell .personal-group + div > ul { padding:0; margin:0 }
@media(max-width:800px) {
  .student-shell .dashboard-header { min-height:70px; padding:12px 5% }
  .student-shell .dashboard-main { padding:15px 14px calc(98px + env(safe-area-inset-bottom)) }
}
</style>
