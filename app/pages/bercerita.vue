<script setup lang="ts">
import { onMounted } from 'vue'
definePageMeta({ layout: 'public' })
const router = useRouter()
onMounted(() => void router.replace('/cerita'))
</script>

<template>
  <InnerPage title="Bercerita">
    <AppAlert>Ruang cerita pindah ke <NuxtLink to="/cerita">Cerita saya</NuxtLink>.</AppAlert>
  </InnerPage>
</template>
