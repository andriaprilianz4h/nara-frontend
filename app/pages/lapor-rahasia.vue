<script setup lang="ts">
definePageMeta({ layout: false, path: '/lapor/rahasia', middleware: 'authenticated' })
useHead({ title: 'Bercerita dengan akun' })
</script>

<template>
  <ReportingWizard mode="confidential" />
</template>
