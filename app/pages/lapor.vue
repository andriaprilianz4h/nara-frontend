<script setup lang="ts">
import { LockKeyhole, VenetianMask } from '@lucide/vue'
definePageMeta({ layout: 'public' })
</script>

<template>
  <InnerPage title="Bagaimana kamu ingin melapor?">
    <ChoiceCard to="/tanpa-nama" title="Tanpa Nama" detail="Tidak perlu masuk atau mengaktifkan akun."><VenetianMask /></ChoiceCard>
    <ChoiceCard to="/login" title="Identitas Rahasia" detail="Pakai akun siswa. Hanya petugas berwenang yang dapat melihat identitasmu."><LockKeyhole /></ChoiceCard>
    <AppAlert>Nama, tempat, foto, atau detail dalam cerita dan bukti bisa membuatmu dikenali, bahkan saat memilih Tanpa Nama.</AppAlert>
  </InnerPage>
</template>
