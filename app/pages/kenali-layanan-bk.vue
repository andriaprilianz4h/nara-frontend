<script setup lang="ts">
definePageMeta({ layout: 'public' })
useHead({ title: 'Kenali layanan BK' })
</script>

<template>
  <InnerPage title="Kenali layanan BK">
    <div class="bk-info">
      <NaruMascot :pose="2" alt="" />
      <p>Kamu bisa menemui guru BK di sekolah untuk membicarakan hal yang sedang kamu hadapi. Kamu boleh mengajak orang dewasa yang kamu percaya saat meminta bantuan.</p>
      <AppAlert>Pengajuan konsultasi daring memakai akun siswa dan waktu yang kamu pilih masih berupa usulan. Jika kamu sedang dalam bahaya, segera cari tempat aman dan temui orang dewasa yang kamu percaya.</AppAlert>
      <AppButton to="/konsultasi">Ajukan konsultasi</AppButton>
    </div>
  </InnerPage>
</template>

<style scoped>
.bk-info { display:grid; justify-items:start; gap:18px; padding:24px; border-radius:24px; background:var(--color-lavender) }
.bk-info img { width:100px; height:100px; object-fit:contain }
.bk-info p { font-size:17px }
</style>
