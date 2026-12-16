<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

const emit = defineEmits<{ submitted: [] }>()
const api = useApi()
const auth = useAuth()
const topics = shallowRef<Array<{ code: string, label: string }>>([])
const topic = ref('')
const requestedAt = ref('')
const loading = ref(true)
const saving = ref(false)
const uncertain = ref(false)
const success = ref(false)
const error = ref('')
const fields = ref<Record<string, string>>({})
const errorFocus = ref<HTMLElement>()
let disposed = false
let account = auth.user?.public_id
const topicSchema = z.array(z.object({ code: z.string().min(1), label: z.string().min(1) }))

async function load() {
  loading.value = true
  error.value = ''
  topics.value = []
  try {
    const response = await api.topics()
    if (disposed || account !== auth.user?.public_id) return
    const parsed = topicSchema.safeParse(response.data)
    if (!parsed.success) throw new Error('Topik belum dapat dibaca')
    topics.value = parsed.data
  } catch (cause) {
    if (!disposed) error.value = cause instanceof Error && cause.message === 'Topik belum dapat dibaca'
      ? 'Topik konsultasi belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { loading.value = false }
}

async function submit() {
  if (saving.value || uncertain.value || success.value || loading.value) return
  fields.value = {}
  error.value = ''
  if (!topics.value.some(item => item.code === topic.value)) fields.value.topic = 'Pilih topik yang tersedia.'
  const instant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(requestedAt.value)
    ? Date.parse(requestedAt.value + ':00+07:00') : NaN
  if (!Number.isFinite(instant) || instant <= Date.now()) fields.value.requested_at = 'Pilih tanggal dan waktu WIB yang akan datang.'
  if (Object.keys(fields.value).length) return
  saving.value = true
  let submissionStarted = false
  try {
    await api.csrf()
    if (disposed || account !== auth.user?.public_id) return
    submissionStarted = true
    const response = await api.requestConsultation(topic.value, requestedAt.value + ':00+07:00')
    if (disposed || account !== auth.user?.public_id) return
    if (!z.object({ state: z.literal('REQUESTED') }).safeParse(response.data).success) throw new Error('Konfirmasi tidak lengkap')
    topic.value = requestedAt.value = ''
    success.value = true
    emit('submitted')
  } catch (cause) {
    if (disposed || account !== auth.user?.public_id) return
    const status = (cause as { status?: number, statusCode?: number })?.status ?? (cause as { statusCode?: number })?.statusCode
    if (status === 401) { auth.clear(); return }
    fields.value = parseApiError(cause).fields
    uncertain.value = submissionStarted && (!status || status === 408 || (status >= 500 && status !== 503))
    error.value = uncertain.value || (cause instanceof Error && cause.message === 'Konfirmasi tidak lengkap')
      ? 'Status pengajuan belum dapat dipastikan. Periksa Konsultasi saya sebelum mengirim ulang.'
      : status === 503 ? 'Layanan konsultasi daring belum tersedia. Temui guru BK di sekolah.'
        : parseApiError(cause).message
    await nextTick()
    errorFocus.value?.focus()
  } finally { saving.value = false }
}

watch(() => auth.user?.public_id, id => {
  if (account && id !== account) {
    topic.value = requestedAt.value = ''
    topics.value = []
    success.value = false
    uncertain.value = false
    error.value = ''
    fields.value = {}
  }
  account = id
  if (id && !disposed) void load()
})
onMounted(() => { account = auth.user?.public_id; void load() })
onBeforeUnmount(() => { disposed = true; topic.value = requestedAt.value = ''; topics.value = [] })
</script>

<template>
  <div v-if="loading" role="status"><AppLoading /> Memuat topik...</div>
  <AppErrorState v-else-if="error && !topics.length" :description="error" @retry="load" />
  <div v-else-if="success" class="consultation-confirm" role="status">
    <AppIcon name="ShieldCheck" :size="32" />
    <h2>Permintaan konsultasimu sudah diterima.</h2>
    <p>Waktu yang kamu pilih masih berupa usulan, bukan jadwal yang sudah dikonfirmasi.</p>
    <AppButton to="/konsultasi-saya">Lihat konsultasi saya</AppButton>
  </div>
  <AppEmptyState v-else-if="!topics.length" title="Topik belum tersedia" description="Coba lagi nanti atau temui guru BK di sekolah." />
  <form v-else class="consultation-form" @submit.prevent="submit">
    <div class="consultation-topics" role="group" aria-label="Topik konsultasi">
      <button v-for="item in topics" :key="item.code" type="button" class="consultation-topic" :aria-pressed="topic === item.code" @click="topic = item.code">{{ item.label }}</button>
    </div>
    <p v-if="fields.topic" class="consultation-error" role="alert">{{ fields.topic }}</p>
    <AppFormField label="Tanggal dan waktu yang kamu usulkan (WIB)" name="requested_at" required :error="fields.requested_at">
      <template #default="{ control }"><input v-bind="control" v-model="requestedAt" type="datetime-local" class="nf-control" /></template>
    </AppFormField>
    <p>Waktu ini adalah usulan. Tunggu konfirmasi sebelum datang.</p>
    <div v-if="error" ref="errorFocus" class="consultation-error" role="alert" tabindex="-1">{{ error }}</div>
    <AppAlert v-if="uncertain">Jangan mengirim ulang sekarang. Buka Konsultasi saya untuk memeriksa apakah permintaan sudah tercatat.</AppAlert>
    <AppButton type="submit" :disabled="saving || uncertain">{{ saving ? 'Mengirim...' : 'Kirim permintaan' }}</AppButton>
  </form>
</template>

<style scoped>
.consultation-form { display:grid; gap:16px; max-width:600px }
.consultation-topics { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr)); gap:10px }
.consultation-topic { padding:14px; min-height:56px; border:1px solid #d9cce7; border-radius:16px; background:var(--color-lavender); text-align:left }
.consultation-topic[aria-pressed=true] { outline:3px solid var(--color-primary); background:var(--color-mint) }
.consultation-form p { font-size:14px }
.consultation-form .btn { justify-self:start }
.consultation-error { padding:10px 14px; border-radius:12px; background:#fff0ed; color:#8d2922 }
.consultation-confirm { display:grid; gap:12px; justify-items:start; padding:20px; border-radius:20px; background:var(--color-mint) }
.consultation-confirm p { font-size:15px }
</style>
