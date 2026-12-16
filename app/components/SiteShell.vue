<script setup lang="ts">
import { useService } from '~/stores/service'

const service = useService()
const auth = useAuth()
const route = useRoute()
const help = useTemplateRef('help')

provide('openLandingHelp', () => help.value?.open())
onMounted(() => {
  void service.check()
  if (!route.path.startsWith('/belajar')) void auth.refreshPortal()
  window.addEventListener('focus', refreshPublicSession)
})
function refreshPublicSession() {
  if (!route.path.startsWith('/belajar')) void auth.refreshPortal()
}
onBeforeUnmount(() => window.removeEventListener('focus', refreshPublicSession))
watch(() => route.path, refreshPublicSession)
</script>

<template>
  <div id="beranda">
    <PublicHeader />
    <main>
      <slot />
      <AppContainer v-if="$route.path !== '/'">
        <AppAlert>Jika kamu dalam bahaya, segera minta bantuan langsung kepada orang dewasa yang kamu percaya.</AppAlert>
      </AppContainer>
    </main>
    <AppContainer><PublicFooter @help="help?.open()" /></AppContainer>
    <LandingHelpDialog ref="help" />
  </div>
</template>
