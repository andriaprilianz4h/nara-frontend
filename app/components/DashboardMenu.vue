<script setup lang="ts">
import { Folder, LayoutDashboard, UserRound } from '@lucide/vue'
import type { DashboardLink } from '~/lib/dashboardNavigation'

defineProps<{ links: DashboardLink[] }>()
const emit = defineEmits<{ select: [] }>()
const icons = new Map([['LayoutDashboard', LayoutDashboard], ['UserRound', UserRound]])
</script>

<template>
  <ul class="dashboard-menu">
    <li v-for="link in links" :key="link.id">
      <NuxtLink v-if="link.route" :to="{ name: link.route }" @click="emit('select')">
        <component :is="icons.get(link.icon) ?? Folder" :size="18" aria-hidden="true" />
        {{ link.label }}
      </NuxtLink>
      <strong v-else>{{ link.label }}</strong>
      <DashboardMenu v-if="link.children.length" :links="link.children" @select="emit('select')" />
    </li>
  </ul>
</template>
