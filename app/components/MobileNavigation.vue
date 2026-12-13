<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import type { DropdownMenuItem } from '@nuxt/ui'
import { parseApiError } from '~/lib/apiErrors'

const links = [
  ['beranda', 'Beranda'], ['ruang', 'Ruang untukmu'], ['cara', 'Cara kerja'], ['faq', 'FAQ']
] as const
const route = useRoute()
const router = useRouter()
const auth = useAuth()
const expanded = ref(false)
const trigger = ref<HTMLButtonElement>()
const active = ref('')
const loggingOut = ref(false)
const logoutError = ref('')
const initials = computed(() => (auth.user?.display_name.trim() || '')
  .split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase('id') || 'A')
const accountItems = computed<DropdownMenuItem[]>(() => [
  ...(auth.permissions.includes('dashboard.view') ? [{ label: 'Dashboard', to: '/dashboard' }] : []),
  ...(auth.permissions.includes('account.self') ? [{ label: 'Pengaturan Akun', to: '/akun' }] : []),
  { label: 'Keluar', onSelect: logout }
])

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  logoutError.value = ''
  try {
    await auth.logout()
    await router.replace('/login')
  } catch (error) {
    logoutError.value = parseApiError(error).message
  } finally {
    loggingOut.value = false
  }
}

function sync() {
  active.value = route.path === '/' ? route.hash.slice(1) || 'beranda' : ''
}

function close() {
  if (expanded.value) trigger.value?.focus()
  expanded.value = false
}

onMounted(sync)
watch(() => route.fullPath, sync)
function dismiss(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) expanded.value = false
}
</script>

<template>
  <div class="navigation" @keydown.esc="close" @focusout="dismiss">
    <div class="account-actions">
      <AppLoading v-if="auth.checking" label="Memeriksa sesi" />
      <template v-else-if="auth.user">
        <AppButton v-if="auth.permissions.includes('dashboard.view')" to="/dashboard" secondary>Dashboard</AppButton>
        <UDropdownMenu :items="accountItems" :modal="false" :disabled="loggingOut"
          :content="{ align: 'end', collisionPadding: 16 }"
          :ui="{ content: 'account-dropdown', item: 'account-item' }"
          @update:open="expanded = false">
          <button type="button" class="account-avatar" aria-label="Menu akun">
            <span aria-hidden="true">{{ initials }}</span>
            <ChevronDown :size="16" aria-hidden="true" />
          </button>
        </UDropdownMenu>
      </template>
      <AppButton v-else-if="auth.status === 'guest'" to="/login" secondary>Masuk</AppButton>
      <AppButton v-else secondary @click="auth.refreshPortal()">Periksa sesi</AppButton>
    </div>
    <button ref="trigger" class="menu" aria-label="Menu" aria-controls="navigation"
      :aria-expanded="expanded" @click="expanded = !expanded">
      <AppIcon :name="expanded ? 'X' : 'Menu'" :size="24" />
    </button>
    <nav id="navigation" :class="{ open: expanded }" aria-label="Navigasi utama">
      <NuxtLink v-for="[id, label] in links" :key="id" :to="'/#' + id"
        :aria-current="active === id ? 'location' : undefined" @click="expanded = false">
        {{ label }}
      </NuxtLink>
    </nav>
    <AppAlert v-if="logoutError" class="logout-error" role="alert">{{ logoutError }}</AppAlert>
  </div>
</template>

<style scoped>
.account-actions {
  order: 2;
  display: flex;
  align-items: center;
  justify-content: end;
  min-inline-size: 6rem;
  gap: 8px;
}
.account-avatar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 48px;
  padding: 4px 8px;
  color: var(--color-primary-dark);
  background: var(--color-mint);
  border-radius: var(--radius-button);
}
.account-avatar:hover { transform: none; }
.logout-error { order: 4; flex-basis: 100%; }
@media (max-width: 760px) {
  .account-actions { margin-inline-start: auto; }
  .account-actions .btn { padding-inline: 10px; }
}
</style>

<style>
.account-dropdown {
  z-index: 20;
  min-width: 12rem;
  background: white;
  border-radius: var(--radius-button);
  color: var(--color-heading);
  padding: 6px;
}
.account-dropdown .account-item {
  min-height: 44px;
  padding-inline: 12px;
  border-radius: var(--radius-button);
  color: var(--color-heading);
  font-size: 1rem;
}
.account-dropdown .account-item[data-highlighted] { background: var(--color-mint); }
</style>
