<script setup lang="ts">
const logoUrl = '/logo.png'
</script>

<template>
  <NuxtLink to="/" class="brand"><img class="logo" :src="logoUrl" alt="NARA, beranda"></NuxtLink>
</template>