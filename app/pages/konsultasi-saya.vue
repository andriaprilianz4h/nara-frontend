<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Konsultasi saya' })
const auth = useAuth()
const api = useApi()
const navigation = useNavigation()
let session = navigation.sessionKey
const topicSchema = z.array(z.object({ code: z.string().min(1), label: z.string().min(1) }))
const consultationSchema = z.array(z.object({ public_id: z.string().uuid(), state: z.string(), requested_at: z.string(), topic: z.string().optional() }))
const topics = shallowRef<z.infer<typeof topicSchema>>([])
const consultations = shallowRef<z.infer<typeof consultationSchema>>([])
const topic = ref('')
const requestedAt = ref('')
const loading = ref(true)
const saving = ref(false)
const cancelling = ref('')
const error = ref('')
const formError = ref('')
const available = ref(false)
let disposed = false
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Waktu belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(parsed) + ' WIB'
}
function state(value: string) {
  return ({ REQUESTED: 'Permintaan dikirim, menunggu konfirmasi', SCHEDULED: 'Jadwal dikonfirmasi', CANCELLED: 'Dibatalkan', COMPLETED: 'Selesai' } as Record<string, string>)[value] ?? 'Status diperbarui'
}
async function load() {
  loading.value = true
  error.value = ''
  available.value = false
  consultations.value = []
  topics.value = []
  const [history, reference] = await Promise.allSettled([api.ownConsultations(), api.topics()])
  if (disposed || session !== navigation.sessionKey) return
  if (history.status === 'rejected') {
    if ((history.reason as { status?: number }).status === 401) auth.clear()
    else error.value = (history.reason as { status?: number }).status === 404
      ? 'Layanan konsultasi daring belum tersedia. Kamu tetap bisa menemui guru BK di sekolah.' : parseApiError(history.reason).message
  } else {
    const parsed = consultationSchema.safeParse(history.value.data)
    if (parsed.success) { consultations.value = parsed.data; available.value = true }
    else error.value = 'Daftar konsultasi belum dapat dibaca. Coba lagi.'
  }
  if (reference.status === 'fulfilled') {
    const parsed = topicSchema.safeParse(reference.value.data)
    if (parsed.success) topics.value = parsed.data
  }
  loading.value = false
}
async function submit() {
  if (saving.value || !available.value) return
  formError.value = ''
  if (!topics.value.some(item => item.code === topic.value)) { formError.value = 'Pilih topik yang tersedia.'; return }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(requestedAt.value) || Date.parse(requestedAt.value + ':00+07:00') <= Date.now()) {
    formError.value = 'Pilih waktu WIB yang akan datang.'
    return
  }
  saving.value = true
  try {
    await api.csrf()
    const result = await api.requestConsultation(topic.value, requestedAt.value + ':00+07:00')
    if (disposed || session !== navigation.sessionKey) return
    if (!z.object({ state: z.literal('REQUESTED') }).safeParse(result.data).success) throw new Error('Konfirmasi tidak lengkap')
    topic.value = requestedAt.value = ''
    await load()
  } catch (cause) {
    if (disposed || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else formError.value = cause instanceof Error && cause.message === 'Konfirmasi tidak lengkap'
      ? 'Status permintaan belum dapat dipastikan. Jangan mengirim ulang sebelum memeriksa daftar.' : parseApiError(cause).message
  } finally { saving.value = false }
}
async function cancel(id: string) {
  if (cancelling.value || !available.value) return
  cancelling.value = id
  formError.value = ''
  try {
    await api.csrf()
    await api.cancelConsultation(id)
    if (!disposed && session === navigation.sessionKey) await load()
  } catch (cause) {
    if (!disposed && session === navigation.sessionKey) formError.value = parseApiError(cause).message
  } finally { cancelling.value = '' }
}
onMounted(() => void load())
watch(() => navigation.sessionKey, key => {
  consultations.value = []
  topics.value = []
  topic.value = requestedAt.value = ''
  if (key) { session = key; void load() }
})
onBeforeUnmount(() => { disposed = true; consultations.value = []; topic.value = requestedAt.value = '' })
</script>

<template>
  <section class="consultations-page">
    <div class="consultations-hero"><div><h1>Konsultasi saya</h1><p>Kamu bisa meminta waktu untuk bicara dengan guru BK.</p></div><NaruMascot :pose="1" alt="" /></div>
    <AppAlert>Permintaan waktu belum menjadi jadwal pasti. Tunggu konfirmasi sebelum datang. Jika kamu membutuhkan bantuan sekarang, temui guru BK atau orang dewasa yang kamu percaya.</AppAlert>
    <div v-if="loading" role="status"><AppLoading /> Memuat konsultasi…</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <template v-else>
      <section class="consultations-card" aria-labelledby="request-title">
        <h2 id="request-title">Minta waktu konsultasi</h2>
        <AppEmptyState v-if="!topics.length" title="Topik belum tersedia" description="Coba lagi nanti atau temui guru BK di sekolah." />
        <form v-else class="consultations-form" @submit.prevent="submit">
          <AppSelect v-model="topic" name="topic" label="Topik" required :options="topics.map(item => ({ value: item.code, label: item.label }))" />
          <AppFormField label="Waktu yang kamu inginkan (WIB)" name="requested_at" required><template #default="{ control }"><input v-bind="control" v-model="requestedAt" type="datetime-local" class="nf-control" /></template></AppFormField>
          <p v-if="formError" role="alert">{{ formError }}</p>
          <AppButton type="submit" :disabled="saving">{{ saving ? 'Mengirim…' : 'Kirim permintaan' }}</AppButton>
        </form>
      </section>
      <section class="consultations-card" aria-labelledby="history-title"><h2 id="history-title">Permintaan saya</h2>
        <AppEmptyState v-if="!consultations.length" title="Belum ada permintaan" description="Permintaan konsultasi akan muncul di sini." />
        <ul v-else><li v-for="item in consultations" :key="item.public_id"><div><strong>{{ item.topic || 'Konsultasi BK' }}</strong><p>{{ date(item.requested_at) }}</p><p>{{ state(item.state) }}</p></div><AppButton v-if="item.state === 'REQUESTED'" secondary :disabled="!!cancelling" @click="cancel(item.public_id)">Batalkan permintaan</AppButton></li></ul>
      </section>
    </template>
  </section>
</template>

<style scoped>
.consultations-page { display:grid; gap:22px; max-width:980px }
.consultations-hero { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:24px; background:var(--color-mint); border-radius:24px }
.consultations-hero h1 { font-size:clamp(28px,5vw,40px); margin:0 }
.consultations-hero img { width:90px; height:90px; object-fit:contain }
.consultations-card { display:grid; gap:14px; padding:24px; background:white; border:1px solid #dce9e4; border-radius:22px }
.consultations-card h2 { margin:0 }
.consultations-form { display:grid; gap:16px; max-width:520px }
.consultations-card ul { list-style:none; display:grid; gap:12px; padding:0; margin:0 }
.consultations-card li { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:16px; border:1px solid #dce9e4; border-radius:16px }
.consultations-card p { font-size:14px }
@media(max-width:500px) { .consultations-card li { flex-direction:column; align-items:start } }
</style>
