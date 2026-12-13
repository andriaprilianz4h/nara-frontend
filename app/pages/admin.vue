<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'authenticated' })
useHead({ title: 'Ruang pengelola' })
</script>

<template>
  <section class="role-home">
    <AppBadge>Ruang pengelola NARA</AppBadge>
    <h1>Halo, {{ useAuth().user?.display_name }}</h1>
    <p>{{ useAuth().user?.school.name }}</p>
    <AppAlert>Ringkasan pengelola akan tersedia setelah fitur dashboard diaktifkan.</AppAlert>
    <AppButton to="/akun">Pengaturan akun</AppButton>
  </section>
</template>
