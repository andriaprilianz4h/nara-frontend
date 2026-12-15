
<script setup lang="ts">
import {
  Menu,
  X,
  Heart,
  School,
  ChevronRight,
  Sparkle,
  ShieldCheck,
  UserRound,
  Search
} from '@lucide/vue'

const icons = {
  Menu,
  X,
  Heart,
  School,
  ChevronRight,
  Sparkle,
  ShieldCheck,
  UserRound,
  Search
}

defineProps<{ name: keyof typeof icons, size?: number }>()
</script>

<template>
  <component :is="icons[name]" :size="size ?? 20" aria-hidden="true" />
</template>
