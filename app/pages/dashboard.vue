<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Dashboard' })
const auth = useAuth()
const navigation = useNavigation()
</script>

<template>
  <StudentDashboard v-if="auth.user?.roles.includes('STUDENT')" :key="navigation.sessionKey" />
  <section v-else class="dashboard-welcome">
    <div>
      <h1>Dashboard</h1>
      <p>Selamat datang, {{ auth.user?.display_name }}.</p>
    </div>
    <NaruMascot :pose="0" />
  </section>
</template>
