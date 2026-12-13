<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Dashboard' })
const auth = useAuth()
</script>

<template>
  <section class="dashboard-welcome">
    <div>
      <h1>Dashboard</h1>
      <p>Selamat datang, {{ auth.user?.display_name }}.</p>
    </div>
    <NaruMascot :pose="0" />
  </section>
</template>
