<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: false })
useHead({ title: 'Lacak ceritamu', meta: [{ name: 'robots', content: 'noindex, nofollow' }, { name: 'referrer', content: 'no-referrer' }] })
if (import.meta.server) useResponseHeader('Cache-Control').value = 'private, no-store'

const api = useApi()
const router = useRouter()
const help = useTemplateRef('help')
const resultHeading = ref<HTMLElement>()
const errorHeading = ref<HTMLElement>()
const numberInput = ref<HTMLInputElement>()
const reportNo = ref('')
const key = ref('')
const showKey = ref(false)
const state = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const error = ref('')
const fields = ref<Record<string, string>>({})
const retrySeconds = ref(0)
const schema = z.object({
  report_no: z.string().regex(/^[A-F0-9]{32}$/),
  status: z.string().min(1),
  timeline: z.array(z.object({ status: z.string().min(1), message: z.string().nullable(), created_at: z.string().min(1) }))
})
const result = shallowRef<z.infer<typeof schema>>()
let controller: AbortController | undefined
let generation = 0
let retryTimer: ReturnType<typeof setInterval> | undefined
let disposed = false

function statusInfo(code: string) {
  return code === 'SUBMITTED'
    ? { label: 'Laporan diterima', description: 'Laporan sudah diterima oleh sistem. Periksa kembali untuk melihat pembaruan dari petugas.' }
    : { label: 'Status diperbarui', description: 'Periksa perkembangan di bawah. Jika membutuhkan bantuan segera, temui orang dewasa yang kamu percaya.' }
}
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Waktu belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(parsed)
}
function clearSensitive() {
  generation++
  controller?.abort()
  controller = undefined
  reportNo.value = ''
  key.value = ''
  showKey.value = false
  result.value = undefined
  error.value = ''
  fields.value = {}
  state.value = 'idle'
  retrySeconds.value = 0
  if (retryTimer) clearInterval(retryTimer)
  retryTimer = undefined
}
function checkAgain() {
  clearSensitive()
  void nextTick(() => numberInput.value?.focus())
}
async function finish() {
  clearSensitive()
  await router.push('/')
}
function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) clearSensitive()
}
function validate() {
  fields.value = {}
  reportNo.value = reportNo.value.trim().toUpperCase()
  key.value = key.value.trim().toLowerCase()
  if (!/^[A-F0-9]{32}$/.test(reportNo.value)) fields.value.report_no = 'Masukkan nomor laporan 32 karakter huruf A–F dan angka 0–9.'
  if (!/^[a-f0-9]{64}$/.test(key.value)) fields.value.key = 'Masukkan kunci akses 64 karakter huruf a–f dan angka 0–9.'
  if (fields.value.report_no) numberInput.value?.focus()
  return !Object.keys(fields.value).length
}
function retryAfter(cause: unknown) {
  const response = (cause as { response?: { headers?: Headers } })?.response
  const seconds = Number(response?.headers?.get?.('Retry-After'))
  return Number.isInteger(seconds) && seconds > 0 ? Math.min(seconds, 3600) : 0
}
async function track() {
  if (state.value === 'loading' || retrySeconds.value > 0 || !validate()) return
  const request = ++generation
  controller = new AbortController()
  state.value = 'loading'
  error.value = ''
  result.value = undefined
  try {
    const response = await api.anonymousTrack({ report_no: reportNo.value, key: key.value }, controller.signal)
    if (disposed || request !== generation) return
    const parsed = schema.safeParse(response.data)
    if (!parsed.success || parsed.data.report_no !== reportNo.value) throw new Error('Respons pelacakan tidak valid')
    key.value = ''
    showKey.value = false
    result.value = parsed.data
    state.value = 'success'
    await nextTick()
    resultHeading.value?.focus()
  } catch (cause) {
    if (disposed || request !== generation) return
    const status = (cause as { status?: number, statusCode?: number })?.status ?? (cause as { statusCode?: number })?.statusCode
    if (status === 422) fields.value = parseApiError(cause).fields
    error.value = status === 404 ? 'Nomor laporan atau kunci akses tidak sesuai. Periksa kembali informasi yang kamu masukkan.'
      : status === 429 ? 'Terlalu banyak percobaan. Silakan coba kembali setelah beberapa saat.'
        : status === 503 ? 'Layanan pelacakan sedang tidak tersedia. Silakan coba kembali nanti.'
          : status === 422 ? 'Periksa kembali nomor laporan dan kunci akses.'
            : cause instanceof Error && cause.message === 'Respons pelacakan tidak valid' ? 'Status laporan belum dapat ditampilkan. Silakan coba kembali nanti.'
              : 'Belum dapat terhubung ke layanan pelacakan. Periksa koneksi internetmu.'
    if (status === 429) {
      retrySeconds.value = retryAfter(cause)
      if (retrySeconds.value) retryTimer = setInterval(() => {
        retrySeconds.value = Math.max(0, retrySeconds.value - 1)
        if (!retrySeconds.value && retryTimer) { clearInterval(retryTimer); retryTimer = undefined }
      }, 1000)
    }
    state.value = 'error'
    await nextTick()
    errorHeading.value?.focus()
  } finally {
    if (request === generation) controller = undefined
  }
}
onMounted(() => {
  window.addEventListener('pagehide', clearSensitive)
  window.addEventListener('pageshow', onPageShow)
})
onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('pagehide', clearSensitive)
  window.removeEventListener('pageshow', onPageShow)
  clearSensitive()
})
</script>

<template>
  <div class="tracking-page">
    <header class="tracking-header"><AppLogo /><NuxtLink to="/" class="tracking-back">Kembali ke beranda</NuxtLink></header>
    <main class="tracking-main">
      <section class="tracking-hero">
        <div><span class="tracking-badge"><AppIcon name="ShieldCheck" :size="18" /> Ruang aman NARA</span><h1>Lacak ceritamu</h1><p>Masukkan nomor laporan dan kunci akses untuk melihat perkembangan ceritamu.</p></div>
        <NaruMascot :pose="1" alt="" />
      </section>
      <AppAlert class="tracking-help">Jika kamu dalam bahaya, segera temui orang dewasa yang kamu percaya. <button type="button" @click="help?.open()">Bantuan langsung</button></AppAlert>

      <section v-if="state === 'success' && result" class="tracking-card tracking-result" aria-labelledby="tracking-result-title">
        <div class="tracking-success-icon"><AppIcon name="ShieldCheck" :size="32" /></div>
        <h2 id="tracking-result-title" ref="resultHeading" tabindex="-1">Laporan ditemukan</h2>
        <p>Berikut status dan perkembangan yang boleh dibagikan kepadamu.</p>
        <dl class="tracking-summary">
          <div><dt>Nomor laporan</dt><dd class="tracking-number">{{ result.report_no }}</dd></div>
          <div><dt>Status saat ini</dt><dd>{{ statusInfo(result.status).label }}</dd></div>
        </dl>
        <p class="tracking-description">{{ statusInfo(result.status).description }}</p>
        <h3>Perkembangan laporan</h3>
        <AppEmptyState v-if="!result.timeline.length" title="Belum ada perkembangan" description="Belum ada pembaruan yang dapat ditampilkan. Periksa kembali nanti." />
        <ol v-else class="tracking-timeline"><li v-for="(event, index) in result.timeline" :key="index"><strong>{{ statusInfo(event.status).label }}</strong><time :datetime="event.created_at">{{ date(event.created_at) }}</time><p v-if="event.message">{{ event.message }}</p></li></ol>
        <div class="tracking-actions"><AppButton secondary @click="checkAgain">Periksa kembali</AppButton><AppButton @click="finish">Selesai dan bersihkan tampilan</AppButton></div>
      </section>

      <section v-else class="tracking-card" aria-labelledby="tracking-form-title">
        <h2 id="tracking-form-title">Periksa laporanmu</h2>
        <p>Gunakan dua informasi yang kamu terima setelah mengirim laporan tanpa nama.</p>
        <form class="tracking-form" autocomplete="off" @submit.prevent="track">
          <AppFormField label="Nomor laporan" name="report_no" required :error="fields.report_no" description="32 karakter huruf A–F dan angka 0–9.">
            <template #default="{ control }"><input v-bind="control" ref="numberInput" v-model="reportNo" class="nf-control" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" :disabled="state === 'loading'" /></template>
          </AppFormField>
          <AppFormField label="Kunci akses" name="key" required :error="fields.key" description="Kunci hanya digunakan untuk pemeriksaan ini dan tidak akan ditampilkan pada hasil.">
            <template #default="{ control }"><div class="tracking-key"><input v-bind="control" v-model="key" class="nf-control" :type="showKey ? 'text' : 'password'" autocomplete="off" autocapitalize="none" spellcheck="false" :disabled="state === 'loading'" /><button type="button" :aria-label="showKey ? 'Sembunyikan kunci akses' : 'Tampilkan kunci akses'" :aria-pressed="showKey" @click="showKey = !showKey">{{ showKey ? 'Sembunyikan' : 'Tampilkan' }}</button></div></template>
          </AppFormField>
          <div v-if="state === 'error'" ref="errorHeading" class="tracking-error" role="alert" tabindex="-1">{{ error }}</div>
          <p v-if="retrySeconds" class="tracking-wait" role="status">Coba lagi dalam {{ retrySeconds }} detik.</p>
          <AppButton type="submit" :disabled="state === 'loading' || retrySeconds > 0"><AppLoading v-if="state === 'loading'" />{{ state === 'loading' ? 'Memeriksa...' : 'Lacak cerita' }}</AppButton>
        </form>
        <AppAlert>Jaga nomor laporan dan kunci aksesmu. Jangan bagikan kepada orang lain atau menuliskannya di perangkat bersama.</AppAlert>
      </section>
      <footer class="tracking-footer"><AppIcon name="ShieldCheck" :size="18" /> Pelacakan tanpa akun. Hasil akan hilang saat kamu meninggalkan halaman ini.</footer>
    </main>
    <LandingHelpDialog ref="help" />
  </div>
</template>

<style scoped>
.tracking-page { min-height:100dvh; background:var(--color-paper) }
.tracking-header { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:16px max(20px,calc((100vw - 1080px)/2)); background:#fff }
.tracking-back { min-height:44px; display:inline-flex; align-items:center; color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:4px }
.tracking-main { width:min(100% - 32px,920px); margin:24px auto 0; padding-bottom:40px; display:grid; gap:20px }
.tracking-hero { display:flex; align-items:center; justify-content:space-between; gap:20px; min-height:205px; padding:28px clamp(20px,4vw,40px); border-radius:28px; background:var(--color-sky) }
.tracking-hero h1 { margin:12px 0; font-size:clamp(32px,5vw,48px) }
.tracking-hero p { font-size:17px; max-width:55ch }
.tracking-hero img { width:clamp(96px,16vw,156px); height:auto; flex:none }
.tracking-badge { display:inline-flex; align-items:center; gap:8px; color:var(--color-primary-dark); font-size:14px; font-weight:900 }
.tracking-help { font-size:15px }
.tracking-help button { color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:3px }
.tracking-card { display:grid; gap:18px; padding:clamp(20px,4vw,36px); border:1px solid #d7e8e3; border-radius:28px; background:#fff; box-shadow:0 8px 30px #0047460a }
.tracking-card h2 { margin:0; font-size:clamp(25px,4vw,34px) }
.tracking-card h3 { margin:10px 0 0; font-size:21px }
.tracking-card > p { font-size:16px; max-width:none }
.tracking-form { display:grid; gap:20px; max-width:620px }
.tracking-key { position:relative; width:100% }
.tracking-key input { padding-right:120px }
.tracking-key button { position:absolute; right:6px; top:4px; bottom:4px; padding:0 10px; color:var(--color-primary-dark); border-radius:10px; font-size:14px }
.tracking-key button:focus-visible { outline:3px solid #8552c0 }
.tracking-error { padding:14px 16px; border-radius:14px; background:#fff0ed; color:#8d2922; font-weight:800 }
.tracking-wait { font-size:14px }
.tracking-form .btn { justify-self:start }
.tracking-result { background:#f5fffa }
.tracking-success-icon { width:56px; height:56px; border-radius:18px; display:grid; place-items:center; background:var(--color-mint); color:var(--color-primary-dark) }
.tracking-summary { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin:0 }
.tracking-summary div { padding:16px; border-radius:16px; background:#fff; border:1px solid #d7e8e3; min-width:0 }
.tracking-summary dt { font-size:14px; color:var(--color-body) }
.tracking-summary dd { margin:4px 0 0; font-weight:900; overflow-wrap:anywhere }
.tracking-description { padding:14px 16px; border-radius:14px; background:var(--color-mint) }
.tracking-timeline { display:grid; gap:14px; margin:0; padding:0; list-style:none }
.tracking-timeline li { border-left:4px solid var(--color-primary); border-radius:0 15px 15px 0; padding:12px 16px; background:#fff; overflow-wrap:anywhere }
.tracking-timeline time { display:block; margin-top:3px; font-size:13px; color:var(--color-body) }
.tracking-timeline p { margin-top:8px; font-size:15px; white-space:pre-wrap; overflow-wrap:anywhere; max-width:none }
.tracking-actions { display:flex; flex-wrap:wrap; gap:12px }
.tracking-footer { display:flex; align-items:center; gap:8px; color:var(--color-body); font-size:13px }
@media (max-width:600px) { .tracking-header { padding:10px 16px } .tracking-back { font-size:13px } .tracking-hero { min-height:0 } .tracking-hero img { width:76px } .tracking-summary { grid-template-columns:1fr } .tracking-actions .btn { width:100% } }
</style>
