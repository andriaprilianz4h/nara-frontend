<script setup lang="ts">
const { toast, dismiss } = useAppToast()
watch(toast, (value, _, cleanup) => {
  if (!value) return
  const timer = setTimeout(dismiss, 6000)
  cleanup(() => clearTimeout(timer))
})
</script>

<template>
  <div v-if="toast" class="nf-toast" :role="toast.tone === 'error' ? 'alert' : 'status'">
    <strong>{{ toast.tone === 'error' ? 'Gagal' : 'Berhasil' }}</strong> {{ toast.message }}
    <button type="button" @click="dismiss">Tutup</button>
  </div>
</template>