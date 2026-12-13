<script setup lang="ts">
definePageMeta({ layout: 'public' })
useHead({ title: 'Narasi Anak, Ruang Aman' })
</script>

<template>
  <div>
    <LandingHero />
    <AppContainer>
      <LandingServices />
      <div class="info">
        <LandingHowItWorks />
        <LandingFaq />
      </div>
    </AppContainer>
  </div>
</template>