<script setup lang="ts">
const modal = useTemplateRef('modal')
defineExpose({ open: () => modal.value?.open() })
</script>

<template>
  <AppModal ref="modal" title="Butuh bantuan sekarang?">
    <template #image><NaruMascot :pose="2" /></template>
    <p>Jika kamu dalam bahaya, cari tempat aman dan segera temui orang dewasa yang kamu percaya. Kamu bisa bilang, “Aku merasa tidak aman. Bisa temani aku sekarang?” Jika orang itu terlibat, pilih orang dewasa lain. Jangan menunggu balasan di sini.</p>
  </AppModal>
</template>