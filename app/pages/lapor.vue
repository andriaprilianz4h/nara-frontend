<script setup lang="ts">
import { ArrowLeft, LockKeyhole, VenetianMask } from '@lucide/vue'
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { useService } from '~/stores/service'

definePageMeta({ layout: false })
useHead({ title: 'Melapor' })
const api = useApi()
const service = useService()
const router = useRouter()
const help = useTemplateRef('help')
const mode = ref<'anonymous' | 'confidential' | ''>('')
const step = ref(0)
const category = ref('')
const reporterType = ref('')
const location = ref('')
const incident = ref('')
const error = ref('')
const loading = ref(false)
const touched = ref(false)
const option = z.object({ code: z.string().min(1), label: z.string().min(1) })
const schema = z.object({ categories: z.array(option), reporter_types: z.array(option), incident_locations: z.array(option) })
const references = shallowRef<z.infer<typeof schema>>()
let disposed = false
function clearDraft() {
  mode.value = ''
  step.value = 0
  category.value = reporterType.value = location.value = incident.value = ''
  touched.value = false
}
async function quickExit() {
  clearDraft()
  await router.replace('/')
}
function goBack() {
  if (step.value > 1) step.value--
  else if (mode.value) clearDraft()
  else void router.push('/')
}
async function loadReferences() {
  loading.value = true
  error.value = ''
  references.value = undefined
  try {
    const response = await api.reportReferences()
    if (disposed) return
    const parsed = schema.safeParse(response.data)
    if (!parsed.success) throw new Error('Pilihan tidak lengkap')
    references.value = parsed.data
    if (!parsed.data.categories.length || !parsed.data.reporter_types.length) error.value = 'Pilihan pelaporan belum tersedia.'
  } catch (cause) {
    if (!disposed) error.value = cause instanceof Error && cause.message === 'Pilihan tidak lengkap'
      ? 'Pilihan pelaporan belum lengkap.' : parseApiError(cause).message
  } finally { loading.value = false }
}
function next() {
  touched.value = true
  if (step.value === 1 && (!category.value || !reporterType.value)) return
  if (step.value === 2 && !incident.value.trim()) return
  touched.value = false
  step.value++
}
onMounted(() => void loadReferences())
onBeforeUnmount(() => { disposed = true; clearDraft() })
</script>

<template>
  <div class="report-page">
    <header class="report-head"><AppLogo /><button type="button" class="exit" @click="quickExit">Keluar cepat</button></header>
    <main class="report-main">
      <button type="button" class="back" @click="goBack"><ArrowLeft :size="18" /> Kembali</button>
      <div class="report-title"><NaruMascot :pose="1" alt="Naru mendengarkan" /><div><h1>Berani bercerita</h1><p>Pilih cara yang terasa paling aman untukmu.</p></div></div>
      <AppAlert>Jika kamu dalam bahaya sekarang, cari tempat aman dan temui orang dewasa yang kamu percaya. <button type="button" class="help" @click="help?.open()">Lihat bantuan langsung</button></AppAlert>
      <AppAlert>Tanpa nama tetap bisa dikenali dari detail seperti nama, tempat, foto, atau isi cerita. Keluar cepat membersihkan isian di halaman ini, tetapi tidak menghapus riwayat browser.</AppAlert>
      <section v-if="!mode" aria-labelledby="method-title">
        <h2 id="method-title">Bagaimana kamu ingin melapor?</h2>
        <div class="methods">
          <NuxtLink to="/lapor/tanpa-nama"><VenetianMask aria-hidden="true" /><strong>Tanpa Nama</strong><span>Tidak perlu masuk atau mengaktifkan akun.</span></NuxtLink>
          <button type="button" @click="mode = 'confidential'; step = 1"><LockKeyhole aria-hidden="true" /><strong>Identitas Rahasia</strong><span>Gunakan akun siswa. Identitasmu dibatasi untuk petugas berwenang.</span></button>
        </div>
      </section>
      <template v-else>
        <nav class="report-steps" aria-label="Langkah pelaporan"><ol><li v-for="(label, index) in ['Kategori', 'Kejadian', 'Tinjau']" :key="label" :aria-current="step === index + 1 ? 'step' : undefined" :class="{ current: step === index + 1 }"><span>{{ index + 1 }}</span>{{ label }}</li></ol></nav>
        <AppAlert v-if="!service.reporting" role="status">Pengiriman laporan belum aktif. Kamu bisa melihat langkah-langkahnya tanpa mengirim apa pun.</AppAlert>
        <AppAlert v-if="mode === 'confidential'" role="status">Identitas Rahasia membutuhkan sesi akun siswa ketika pengiriman tersedia.</AppAlert>
        <div v-if="loading" role="status"><AppLoading /> Memuat pilihan…</div>
        <AppErrorState v-else-if="error" :description="error" @retry="loadReferences" />
        <template v-else-if="references">
          <section v-if="step === 1" class="report-fields" aria-labelledby="category-title">
            <h2 id="category-title">Kategori</h2>
            <AppSelect v-model="category" name="category" label="Kategori kejadian" required :options="references.categories.map(item => ({ value: item.code, label: item.label }))" :error="touched && !category ? 'Pilih kategori.' : ''" />
            <AppSelect v-model="reporterType" name="reporter_type" label="Kamu melapor sebagai" required :options="references.reporter_types.map(item => ({ value: item.code, label: item.label }))" :error="touched && !reporterType ? 'Pilih posisi pelapor.' : ''" />
          </section>
          <section v-else-if="step === 2" class="report-fields" aria-labelledby="incident-title">
            <h2 id="incident-title">Kejadian</h2>
            <AppSelect v-model="location" name="location" label="Lokasi kejadian" :options="[{ value: '', label: 'Belum tahu' }, ...references.incident_locations.map(item => ({ value: item.code, label: item.label }))]" />
            <AppTextarea v-model="incident" name="incident" label="Ceritakan kejadian" required :rows="5" :error="touched && !incident.trim() ? 'Ceritakan kejadian sebelum melanjutkan.' : ''" description="Hindari detail pengenal jika memilih Tanpa Nama." />
          </section>
          <section v-else class="report-fields" aria-labelledby="review-title">
            <h2 id="review-title">Tinjau pilihanmu</h2>
            <dl><dt>Metode</dt><dd>{{ mode === 'anonymous' ? 'Tanpa Nama' : 'Identitas Rahasia' }}</dd><dt>Kategori</dt><dd>{{ references.categories.find(item => item.code === category)?.label }}</dd><dt>Posisi pelapor</dt><dd>{{ references.reporter_types.find(item => item.code === reporterType)?.label }}</dd><dt>Lokasi</dt><dd>{{ references.incident_locations.find(item => item.code === location)?.label || 'Belum tahu' }}</dd></dl>
            <p>Periksa kembali ceritamu. Isian sensitif tidak ditampilkan ulang pada layar tinjau.</p>
          </section>
          <div class="report-actions"><AppButton v-if="step < 3" type="button" @click="next">Lanjut</AppButton><AppAlert v-else>Pengiriman belum tersedia. Tidak ada laporan yang dikirim.</AppAlert></div>
        </template>
      </template>
    </main>
    <LandingHelpDialog ref="help" />
  </div>
</template>

<style scoped>
.report-page { min-height:100vh; background:var(--color-paper) }
.report-head { display:flex; justify-content:space-between; align-items:center; padding:12px clamp(16px,5vw,64px); border-bottom:1px solid #dce9e4 }
.exit { color:#004746; border:2px solid #007a76; border-radius:14px; padding:10px 16px }
.report-main { width:min(820px,calc(100% - 32px)); margin:24px auto 72px; display:grid; gap:20px }
.back,.help { display:inline-flex; align-items:center; gap:6px; color:#006e68; text-decoration:underline }
.back { justify-self:start }
.report-title { display:flex; align-items:center; gap:18px }
.report-title img { width:78px; height:78px; object-fit:contain }
.report-title h1 { font-size:clamp(28px,5vw,42px); margin:0 }
.report-main p { max-width:none }
.methods { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:16px }
.methods button,.methods a { text-align:left; display:grid; gap:12px; padding:24px; background:white; border:1px solid #d7e9e3; border-radius:22px }
.methods svg { color:#007a76 }
.methods span { font-size:14px; font-weight:600; color:var(--color-body) }
.report-steps ol { list-style:none; display:flex; gap:8px; padding:0; margin:0 }
.report-steps li { flex:1; display:flex; align-items:center; gap:8px; font-size:14px }
.report-steps span { display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:#e9f3ee }
.report-steps .current span { background:#007a76; color:white }
.report-fields { display:grid; gap:16px; padding:24px; border-radius:22px; background:white; border:1px solid #d7e9e3 }
.report-fields h2 { margin:0 }
.report-fields dl { display:grid; grid-template-columns:1fr 1fr; gap:8px }
.report-fields dt { font-weight:800 }
.report-actions { display:flex; justify-content:flex-end }
@media(max-width:600px) { .methods { grid-template-columns:1fr } .report-fields { padding:18px } .report-steps li { font-size:12px } }
</style>
