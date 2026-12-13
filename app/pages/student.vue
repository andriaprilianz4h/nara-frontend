<script setup lang="ts">
definePageMeta({ layout: 'student', middleware: 'authenticated' })
useHead({ title: 'Ruang siswa' })
</script>

<template>
  <section class="role-home">
    <AppBadge>Ruang siswa NARA</AppBadge>
    <h1>Hai, {{ useAuth().user?.display_name }}</h1>
    <p>{{ useAuth().user?.school.name }}</p>
    <AppAlert>Pelaporan online belum aktif. Jika kamu dalam bahaya, segera hubungi orang dewasa yang kamu percaya.</AppAlert>
    <AppButton to="/akun">Pengaturan akun</AppButton>
  </section>
</template>
