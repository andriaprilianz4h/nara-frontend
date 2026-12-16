<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Konsultasi saya' })
const auth = useAuth()
const api = useApi()
const navigation = useNavigation()
const help = useTemplateRef('help')
const confirm = useTemplateRef('confirm')
const schema = z.array(z.object({
  public_id: z.string().uuid(), state: z.string().min(1), requested_at: z.string().min(1),
  topic: z.string().min(1), created_at: z.string().optional()
}))
const consultations = shallowRef<z.infer<typeof schema>>([])
const loading = ref(true)
const error = ref('')
const cancelError = ref('')
const cancelling = ref(false)
const selected = ref('')
let account = auth.user?.public_id
let disposed = false

function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Waktu belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(parsed) + ' WIB'
}
function label(value: string) {
  return ({ REQUESTED: 'Menunggu konfirmasi', SCHEDULED: 'Jadwal dikonfirmasi', CANCELLED: 'Dibatalkan', COMPLETED: 'Selesai' } as Record<string, string>)[value] ?? 'Status diperbarui'
}
async function load() {
  loading.value = true
  error.value = ''
  consultations.value = []
  const requestAccount = account
  try {
    const response = await api.ownConsultations()
    if (disposed || requestAccount !== auth.user?.public_id) return
    const parsed = schema.safeParse(response.data)
    if (!parsed.success) throw new Error('Riwayat tidak lengkap')
    consultations.value = parsed.data
  } catch (cause) {
    if (disposed || requestAccount !== auth.user?.public_id) return
    const status = (cause as { status?: number })?.status
    if (status === 401) auth.clear()
    else error.value = status === 404 ? 'Layanan konsultasi daring belum tersedia. Kamu tetap bisa menemui guru BK di sekolah.'
      : cause instanceof Error && cause.message === 'Riwayat tidak lengkap' ? 'Riwayat konsultasi belum dapat dibaca. Coba lagi.'
        : parseApiError(cause).message
  } finally { loading.value = false }
}
function askCancel(id: string) {
  selected.value = id
  cancelError.value = ''
  confirm.value?.open()
}
async function cancel() {
  if (!selected.value || cancelling.value) return
  cancelling.value = true
  cancelError.value = ''
  const id = selected.value
  try {
    await api.csrf()
    const response = await api.cancelConsultation(id)
    if (disposed || account !== auth.user?.public_id) return
    if (!z.object({ state: z.literal('CANCELLED') }).safeParse(response.data).success) throw new Error('Konfirmasi tidak lengkap')
    selected.value = ''
    confirm.value?.close()
    await load()
  } catch (cause) {
    if (disposed || account !== auth.user?.public_id) return
    const status = (cause as { status?: number })?.status
    if (status === 401) { auth.clear(); return }
    cancelError.value = cause instanceof Error && cause.message === 'Konfirmasi tidak lengkap'
      ? 'Pembatalan belum dapat dipastikan. Periksa daftar sebelum mencoba lagi.'
      : parseApiError(cause).message
  } finally { cancelling.value = false }
}
watch(() => navigation.sessionKey, () => {
  account = auth.user?.public_id
  consultations.value = []
  selected.value = ''
  confirm.value?.close()
  if (account) void load()
})
onMounted(() => { account = auth.user?.public_id; void load() })
onBeforeUnmount(() => { disposed = true; consultations.value = []; selected.value = '' })
</script>

<template>
  <section class="consultations-page">
    <div class="consultations-hero"><div><h1>Konsultasi saya</h1><p>Lihat permintaan konsultasi dari akunmu.</p></div><NaruMascot :pose="1" alt="" /></div>
    <AppAlert>Waktu yang diusulkan belum menjadi jadwal pasti. Jika kamu membutuhkan bantuan sekarang, temui guru BK atau orang dewasa yang kamu percaya. <button type="button" class="help-link" @click="help?.open()">Bantuan langsung</button></AppAlert>
    <AppButton to="/konsultasi">Ajukan konsultasi baru</AppButton>
    <div v-if="loading" role="status"><AppLoading /> Memuat konsultasi...</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <AppEmptyState v-else-if="!consultations.length" title="Belum ada permintaan" description="Permintaan konsultasi milikmu akan muncul di sini." />
    <ul v-else class="consultations-list"><li v-for="item in consultations" :key="item.public_id">
      <div><strong>{{ item.topic }}</strong><p>Status: {{ label(item.state) }}</p><p>Waktu usulan: {{ date(item.requested_at) }}</p><p v-if="item.created_at">Diajukan: {{ date(item.created_at) }}</p></div>
      <AppButton v-if="item.state === 'REQUESTED'" secondary @click="askCancel(item.public_id)">Batalkan permintaan</AppButton>
    </li></ul>
    <AppModal ref="confirm" title="Batalkan permintaan konsultasi?">
      <p>Permintaan ini akan ditandai dibatalkan. Kamu dapat mengajukan permintaan baru nanti.</p>
      <p v-if="cancelError" role="alert" class="cancel-error">{{ cancelError }}</p>
      <template #actions><AppButton secondary @click="confirm?.close()">Kembali</AppButton><AppButton :disabled="cancelling" @click="cancel">{{ cancelling ? 'Membatalkan...' : 'Ya, batalkan' }}</AppButton></template>
    </AppModal>
    <LandingHelpDialog ref="help" />
  </section>
</template>

<style scoped>
.consultations-page { display:grid; gap:20px; max-width:980px }
.consultations-hero { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:24px; border-radius:24px; background:var(--color-lavender) }
.consultations-hero h1 { margin:0 0 8px; font-size:clamp(28px,5vw,40px) }
.consultations-hero p { font-size:16px }
.consultations-hero img { width:90px; height:90px; object-fit:contain }
.consultations-page > .btn { justify-self:start }
.consultations-list { display:grid; gap:12px; padding:0; margin:0; list-style:none }
.consultations-list li { display:flex; justify-content:space-between; align-items:center; gap:14px; padding:18px; border:1px solid #e3d9ed; border-radius:18px; background:#fff }
.consultations-list p { font-size:14px; margin-top:4px }
.cancel-error { color:#8d2922 }
.help-link { color:var(--color-primary-dark); text-decoration:underline }
@media(max-width:560px) { .consultations-hero img { width:70px; height:70px } .consultations-list li { flex-direction:column; align-items:stretch } }
</style>
