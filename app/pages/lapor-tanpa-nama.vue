<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { useService } from '~/stores/service'

definePageMeta({ layout: false, path: '/lapor/tanpa-nama' })
useHead({ title: 'Laporan Tanpa Nama' })
const api = useApi()
const service = useService()
const router = useRouter()
const help = useTemplateRef('help')
const option = z.object({ code: z.string().min(1), label: z.string().min(1) })
const refsSchema = z.object({ categories: z.array(option), reporter_types: z.array(option), incident_locations: z.array(option) })
const receiptSchema = z.object({ report_no: z.string().min(1), key: z.string().min(1) })
const references = shallowRef<z.infer<typeof refsSchema>>()
const receipt = shallowRef<z.infer<typeof receiptSchema>>()
const category = ref('')
const reporterType = ref('')
const location = ref('')
const narrative = ref('')
const urgent = ref(false)
const conflict = ref(false)
const evidence = shallowRef<File>()
const loading = ref(true)
const sending = ref(false)
const uncertain = ref(false)
const error = ref('')
const fields = ref<Record<string, string>>({})
let disposed = false

function clearSensitive() {
  narrative.value = ''
  receipt.value = undefined
  evidence.value = undefined
  category.value = reporterType.value = location.value = ''
  urgent.value = conflict.value = false
}
async function quickExit() {
  clearSensitive()
  await router.replace('/')
}
async function loadReferences() {
  loading.value = true
  error.value = ''
  references.value = undefined
  try {
    const result = await api.reportReferences()
    if (disposed) return
    const parsed = refsSchema.safeParse(result.data)
    if (!parsed.success || !parsed.data.categories.length || !parsed.data.reporter_types.length) throw new Error('Referensi tidak lengkap')
    references.value = parsed.data
  } catch (cause) {
    if (!disposed) error.value = cause instanceof Error && cause.message === 'Referensi tidak lengkap'
      ? 'Pilihan pelaporan belum tersedia.' : parseApiError(cause).message
  } finally { loading.value = false }
}
function chooseEvidence(event: Event) {
  const input = event.target as HTMLInputElement
  evidence.value = input.files?.[0]
}
async function submit() {
  if (sending.value || uncertain.value || receipt.value || !service.reporting || !references.value) return
  fields.value = {}
  error.value = ''
  if (!references.value.categories.some(item => item.code === category.value)) fields.value.category = 'Pilih kategori.'
  if (!references.value.reporter_types.some(item => item.code === reporterType.value)) fields.value.reporter_type = 'Pilih posisi pelapor.'
  if (!narrative.value.trim() || narrative.value.length > 10000) fields.value.narrative = 'Isi cerita wajib diisi, maksimal 10.000 karakter.'
  if (Object.keys(fields.value).length) return
  sending.value = true
  try {
    const result = await api.anonymousReport({ category: category.value, reporter_type: reporterType.value,
      narrative: narrative.value, ...(location.value ? { location: location.value } : {}), urgent: urgent.value, conflict: conflict.value })
    if (disposed) return
    const parsed = receiptSchema.safeParse(result.data)
    if (!parsed.success) throw new Error('Konfirmasi belum lengkap')
    narrative.value = ''
    receipt.value = parsed.data
  } catch (cause) {
    if (disposed) return
    const parsed = parseApiError(cause)
    fields.value = parsed.fields
    uncertain.value = cause instanceof Error && cause.message === 'Konfirmasi belum lengkap' || !('status' in Object(cause))
    error.value = uncertain.value ? 'Status pengiriman belum dapat dipastikan. Jangan kirim ulang sebelum memeriksa laporan.' : parsed.message
  } finally { sending.value = false }
}
onMounted(() => void loadReferences())
onBeforeUnmount(() => { disposed = true; clearSensitive() })
</script>

<template>
  <div class="anonymous-page">
    <header class="anonymous-header"><AppLogo /><button type="button" @click="quickExit">Keluar cepat</button></header>
    <main class="anonymous-main">
      <h1>Laporan Tanpa Nama</h1>
      <AppAlert>Detail dalam cerita atau bukti dapat mengungkap identitasmu. Jika kamu dalam bahaya, segera temui orang dewasa yang kamu percaya. <button type="button" @click="help?.open()">Bantuan langsung</button></AppAlert>
      <AppAlert v-if="!service.reporting" role="status">Pelaporan online belum aktif. Kamu belum dapat mengirim laporan.</AppAlert>
      <section v-if="receipt" class="receipt" aria-labelledby="receipt-title">
        <h2 id="receipt-title">Laporan tersimpan</h2>
        <p>Catat nomor dan kunci ini sekarang. Kunci hanya ditampilkan sekali dan diperlukan untuk memeriksa laporan.</p>
        <dl><dt>Nomor laporan</dt><dd>{{ receipt.report_no }}</dd><dt>Kunci akses</dt><dd class="secret">{{ receipt.key }}</dd></dl>
        <AppAlert v-if="evidence">Laporan sudah tersimpan. Unggah bukti belum tersedia. Simpan berkasmu untuk ditambahkan saat layanan unggah aktif.</AppAlert>
        <NuxtLink to="/cek-laporan">Cara memeriksa laporan</NuxtLink>
        <button type="button" @click="quickExit">Selesai dan bersihkan tampilan</button>
      </section>
      <template v-else>
        <div v-if="loading" role="status"><AppLoading /> Memuat pilihan…</div>
        <AppErrorState v-else-if="error && !references" :description="error" @retry="loadReferences" />
        <form v-else-if="references" class="anonymous-form" @submit.prevent="submit">
          <AppSelect v-model="category" name="category" label="Kategori kejadian" required :options="references.categories.map(item => ({ label: item.label, value: item.code }))" :error="fields.category" />
          <AppSelect v-model="reporterType" name="reporter_type" label="Kamu melapor sebagai" required :options="references.reporter_types.map(item => ({ label: item.label, value: item.code }))" :error="fields.reporter_type" />
          <AppSelect v-model="location" name="location" label="Lokasi kejadian" :options="[{ label: 'Belum tahu', value: '' }, ...references.incident_locations.map(item => ({ label: item.label, value: item.code }))]" :error="fields.location" />
          <AppTextarea v-model="narrative" name="narrative" label="Ceritakan kejadian" required :rows="7" :error="fields.narrative" description="Hindari nama dan detail pengenal jika tidak diperlukan." />
          <label><input v-model="urgent" type="checkbox"> Saya merasa ada bahaya yang mendesak</label>
          <label><input v-model="conflict" type="checkbox"> Petugas yang biasa menangani mungkin terlibat</label>
          <label class="evidence">Bukti opsional<input type="file" @change="chooseEvidence"><small>Unggah bukti belum tersedia. Berkas yang dipilih tidak dikirim.</small></label>
          <AppAlert v-if="error" role="alert">{{ error }}</AppAlert>
          <AppButton type="submit" :disabled="!service.reporting || sending || uncertain">{{ sending ? 'Mengirim…' : 'Kirim laporan' }}</AppButton>
        </form>
      </template>
    </main>
    <LandingHelpDialog ref="help" />
  </div>
</template>

<style scoped>
.anonymous-page { min-height:100vh; background:var(--color-paper) }
.anonymous-header { display:flex; justify-content:space-between; align-items:center; padding:14px clamp(16px,5vw,64px); border-bottom:1px solid #dce9e4 }
.anonymous-header button,.receipt button { border:2px solid #007a76; padding:10px 16px; border-radius:14px }
.anonymous-main { width:min(760px,calc(100% - 32px)); margin:32px auto 80px; display:grid; gap:20px }
.anonymous-main h1 { font-size:clamp(30px,6vw,45px); margin:0 }
.anonymous-main p { max-width:none }
.anonymous-form,.receipt { display:grid; gap:18px; padding:clamp(16px,4vw,30px); background:white; border:1px solid #dce9e4; border-radius:24px }
.anonymous-form label { display:flex; align-items:center; gap:10px; font-size:15px }
.anonymous-form .evidence { display:grid; gap:6px }
.anonymous-form small { color:var(--color-body) }
.receipt dl { display:grid; gap:6px; margin:0 }
.receipt dt { font-weight:800 }
.receipt dd { margin:0; overflow-wrap:anywhere; background:#eefaf5; padding:12px; border-radius:10px }
.receipt .secret { font-family:ui-monospace,monospace; user-select:text }
</style>
