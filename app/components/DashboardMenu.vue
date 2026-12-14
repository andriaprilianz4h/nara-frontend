<script setup lang="ts">
import { BookHeart, Calendar, ChevronDown, FileText, Folder, Heart, LayoutDashboard, UserRound } from '@lucide/vue'
import { navigationRoute, type NavigationItem } from '~/lib/dashboardNavigation'

const props = defineProps<{ items: NavigationItem[] }>()
const emit = defineEmits<{ select: [] }>()
const route = useRoute()
const router = useRouter()
const icons = new Map(Object.entries({ BookHeart, Calendar, FileText, Folder, Heart, LayoutDashboard, UserRound }))
const expanded = ref<Record<string, boolean>>(Object.create(null))
const id = useId()
const destination = (item: NavigationItem) => navigationRoute(item.route_name, name => router.hasRoute(name))
function isActive(item: NavigationItem) {
  const name = destination(item)
  return !!name && name === route.name
}
function hasActiveChild(item: NavigationItem): boolean {
  return item.children.some(child => isActive(child) || hasActiveChild(child))
}
function isOpen(item: NavigationItem) {
  return expanded.value[item.public_id] ?? (item.code === 'SELF' || hasActiveChild(item))
}
function toggle(item: NavigationItem) {
  expanded.value[item.public_id] = !isOpen(item)
}
watch([() => route.name, () => props.items], () => {
  expanded.value = Object.create(null)
})
</script>

<template>
  <ul class="dashboard-menu">
    <li v-for="(item, index) in items" :key="item.public_id">
      <div class="dashboard-menu-row" :class="{ 'active-parent': hasActiveChild(item), 'personal-group': item.code === 'SELF' }">
        <NuxtLink v-if="destination(item)" :to="{ name: destination(item) }" @click="emit('select')">
          <component :is="icons.get(item.icon ?? '') ?? Folder" :size="18" aria-hidden="true" />
          {{ item.label }}
        </NuxtLink>
        <button v-else-if="item.route_name === null && item.children.length" type="button"
          :aria-expanded="isOpen(item)" :aria-controls="id + '-' + index" @click="toggle(item)">
          <component :is="icons.get(item.icon ?? '') ?? Folder" :size="18" aria-hidden="true" />
          {{ item.label }}
          <ChevronDown :size="16" aria-hidden="true" class="menu-chevron" />
        </button>
        <span v-else class="dashboard-menu-unavailable" aria-disabled="true">
          <component :is="icons.get(item.icon ?? '') ?? Folder" :size="18" aria-hidden="true" />
          <span>{{ item.label }}<small v-if="item.route_name !== null">Belum tersedia</small></span>
        </span>
        <button v-if="item.route_name !== null && item.children.length" type="button"
          :aria-label="'Submenu ' + item.label" :aria-expanded="isOpen(item)" :aria-controls="id + '-' + index"
          @click="toggle(item)"><ChevronDown :size="16" aria-hidden="true" /></button>
      </div>
      <div v-if="item.children.length" v-show="isOpen(item)" :id="id + '-' + index">
        <DashboardMenu :items="item.children" @select="emit('select')" />
      </div>
    </li>
  </ul>
</template>
