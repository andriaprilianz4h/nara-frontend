<script setup lang="ts">
import { BookOpen, FileText, Heart, House, MessagesSquare } from '@lucide/vue'
import { navigationRoute, type NavigationItem } from '~/lib/dashboardNavigation'

const props = defineProps<{ items: NavigationItem[] }>()
const router = useRouter()

// Susunan visual tab dari referensi siswa. Keberadaan setiap tab mengikuti data API.
const presentation = [
  { routeName: 'dashboard', label: 'Beranda', icon: House },
  { routeName: 'my-reports', label: 'Laporan', icon: FileText },
  { routeName: 'my-stories', label: 'Bercerita', icon: Heart },
  { routeName: 'my-consultations', label: 'BK', icon: MessagesSquare },
  { routeName: 'belajar', label: 'Belajar', icon: BookOpen }
] as const

const tabs = computed(() => {
  const byRoute = new Map<string, NavigationItem>()
  function index(items: NavigationItem[]) {
    for (const item of items) {
      if (item.route_name && !byRoute.has(item.route_name)) byRoute.set(item.route_name, item)
      index(item.children)
    }
  }
  index(props.items)
  return presentation.flatMap(tab => {
    const item = byRoute.get(tab.routeName)
    return item ? [{
      ...tab, item,
      destination: navigationRoute(item.route_name, name => router.hasRoute(name))
    }] : []
  })
})
</script>

<template>
  <nav v-if="tabs.length" class="dashboard-bottom" aria-label="Navigasi bawah">
    <ul>
      <li v-for="tab in tabs" :key="tab.item.public_id">
        <NuxtLink v-if="tab.destination" :to="{ name: tab.destination }" :title="tab.item.label">
          <component :is="tab.icon" :size="21" aria-hidden="true" />
          <span>{{ tab.label }}</span>
        </NuxtLink>
        <span v-else class="dashboard-tab-unavailable" aria-disabled="true"
          :title="tab.item.label + ' belum tersedia'">
          <component :is="tab.icon" :size="21" aria-hidden="true" />
          <span>{{ tab.label }}<span class="sr-only"> (belum tersedia)</span></span>
        </span>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.dashboard-shell nav.dashboard-bottom { display: none; }
@media (max-width: 800px) {
  .dashboard-shell nav.dashboard-bottom {
    display: block;
    position: fixed;
    inset: auto 0 0;
    z-index: 4;
    padding: 6px 12px calc(6px + env(safe-area-inset-bottom));
    background: white;
    border-top: 1px solid #e4eae6;
  }
  .dashboard-bottom ul {
    display: flex;
    justify-content: space-evenly;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .dashboard-bottom li { min-width: 0; padding: 0; }
  .dashboard-bottom a, .dashboard-tab-unavailable {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 48px;
    padding: 6px 8px;
    border-radius: 14px;
    color: var(--color-heading);
    font-size: 12px;
    font-weight: 800;
  }
  .dashboard-bottom a[aria-current="page"] {
    color: white;
    background: var(--color-primary);
  }
  .dashboard-tab-unavailable { color: var(--color-body); opacity: .75; }
}
</style>
