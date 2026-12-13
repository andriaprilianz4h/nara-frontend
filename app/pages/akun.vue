<script setup lang="ts">
import { LockKeyhole } from '@lucide/vue'
import { passwordChangeSchema } from '~/lib/validation'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Akun' })

const api = useApi()
const auth = useAuth()
const values = reactive({ current_password: '', password: '', password_confirmation: '' })
const issues = ref<Record<string, string>>({})
const { confirm, dialog } = useConfirmDialog()
const message = ref('')
const busy = ref(false)
const logoutBusy = ref(false)
const schema = passwordChangeSchema
onBeforeUnmount(() => {
  values.current_password = ''
  values.password = ''
  values.password_confirmation = ''
})
function invalid(event: { errors: { name?: string, message: string }[] }) {
  for (const issue of event.errors) if (issue.name) issues.value[issue.name] = issue.message
  const first = event.errors[0]?.name
  if (first) document.getElementById('account-' + first)?.focus()
}
async function changePassword() {
  busy.value = true
  issues.value = {}
  message.value = ''
  try {
    await api.csrf()
    const response = await api.changePassword(values.current_password, values.password, values.password_confirmation)
    message.value = response.message
    values.current_password = ''
    values.password = ''
    values.password_confirmation = ''
  } catch (error) {
    const result = parseApiError(error)
    issues.value = result.fields
    message.value = result.message
  } finally {
    busy.value = false
  }
}
async function logout() {
  if (!await confirm('Kamu akan keluar dari akun NARA pada perangkat ini.')) return
  logoutBusy.value = true
  message.value = ''
  try {
    await auth.logout()
    await navigateTo('/login', { replace: true })
  } catch (error) {
    const result = parseApiError(error)
    issues.value = result.fields
    message.value = result.message
  } finally {
    logoutBusy.value = false
  }
}
</script>

<template>
  <InnerPage title="Pengaturan akun">
      <AppAlert v-if="auth.user" role="status">
        {{ auth.user.display_name }} · {{ auth.user.school.name }}
      </AppAlert>
    <AppAlert v-if="message" role="status">{{ message }}</AppAlert>
    <UForm :schema="schema" :state="values" :validate-on="[]" novalidate class="account-form"
      @error="invalid" @submit="changePassword">
      <AppPasswordInput id="account-current_password" v-model="values.current_password" name="current_password"
        label="Kata sandi saat ini" autocomplete="current-password" required :disabled="busy"
        :error="issues.current_password" />
      <AppPasswordInput id="account-password" v-model="values.password" name="password" label="Kata sandi baru"
        autocomplete="new-password" required checklist :disabled="busy" :error="issues.password"
        :leading-icon="LockKeyhole" />
      <AppPasswordInput id="account-password_confirmation" v-model="values.password_confirmation"
        name="password_confirmation" label="Ulangi kata sandi baru" autocomplete="new-password" required
        :match="values.password" :disabled="busy" :error="issues.password_confirmation" />
      <AppButton type="submit" :disabled="busy || auth.status !== 'authenticated'">
        {{ busy ? 'Menyimpan…' : 'Ganti kata sandi' }}
      </AppButton>
    </UForm>
    <AppButton secondary :disabled="logoutBusy" @click="logout">
      {{ logoutBusy ? 'Keluar…' : 'Keluar dari akun' }}
    </AppButton>
    <AppConfirmDialog ref="dialog" />
  </InnerPage>
</template>

<style scoped>
.account-form { display: grid; gap: 18px; }
</style>
