<script setup lang="ts">
import { useService } from '~/stores/service'
const service = useService()
defineEmits<{ help: [] }>()
</script>

<template>
  <footer>
    <span>NARA · Narasi Anak, Ruang Aman</span>
    <div role="status">
      <button v-if="service.status === 'offline'" @click="service.check">Koneksi terputus · Coba lagi</button>
      <button v-else-if="service.status === 'online' && !service.school" @click="service.check">Muat ulang profil sekolah</button>
      <span v-else class="sr-only">{{ service.status === 'loading' ? 'Memeriksa koneksi…' : 'Terhubung ke server' }}</span>
    </div>
    <button @click="$emit('help')">Bantuan langsung</button>
  </footer>
</template>