<script setup lang="ts">
import { useService } from '~/stores/service'

const service = useService()
const help = useTemplateRef('help')

function openHelp() {
  help.value?.open()
}

provide('openLandingHelp', openHelp)
onMounted(service.check)
</script>

<template>
  <header class="login-header">
    <AppContainer>
      <AppLogo />
      <NuxtLink to="/">Kembali ke beranda</NuxtLink>
    </AppContainer>
  </header>
  <main>
    <AppContainer class="login-container"><slot /></AppContainer>
  </main>
  <AppContainer><PublicFooter @help="openHelp" /></AppContainer>
  <LandingHelpDialog ref="help" />
</template>

<style scoped>
.login-container { padding-block: clamp(20px, 4vw, 48px); }
.login-header a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
