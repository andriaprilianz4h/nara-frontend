<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Laporan saya' })
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
const service = useService()
const schema = z.array(z.object({ public_id: z.string().uuid(), report_no: z.string().min(1), status: z.string().min(1), created_at: z.string().min(1) }))
const reports = shallowRef<z.infer<typeof schema>>([])
const page = ref(1)
const hasNext = ref(false)
const loading = ref(true)
const error = ref('')
const notice = ref('')
let session = navigation.sessionKey
let request = 0
let disposed = false

function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Tanggal belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(parsed)
}
function status(value: string) {
  return ({ SUBMITTED: 'Diterima', IN_REVIEW: 'Sedang ditinjau', CLOSED: 'Selesai' } as Record<string, string>)[value] ?? 'Status diperbarui'
}
function description(value: string) {
  return ({ SUBMITTED: 'Laporanmu sudah diterima.', IN_REVIEW: 'Laporanmu sedang ditinjau.', CLOSED: 'Penanganan laporan ini telah selesai.' } as Record<string, string>)[value] ?? 'Lihat perkembangan untuk informasi terbaru.'
}
async function load(next = 1) {
  const current = ++request
  loading.value = true
  error.value = ''
  notice.value = ''
  try {
    const result = await api.ownReports(next)
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = schema.safeParse(result.data)
    if (!parsed.success) throw new Error('Riwayat tidak lengkap')
    if (next > 1 && !parsed.data.length) {
      hasNext.value = false
      notice.value = 'Tidak ada halaman berikutnya.'
      return
    }
    page.value = next
    reports.value = parsed.data
    hasNext.value = parsed.data.length === 25
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    reports.value = []
    hasNext.value = false
    if ((cause as { status?: number }).status === 401) auth.clear()
    else error.value = cause instanceof Error && cause.message === 'Riwayat tidak lengkap'
      ? 'Riwayat belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally {
    if (current === request) loading.value = false
  }
}
onMounted(() => void load())
watch(() => navigation.sessionKey, key => {
  request++
  session = key
  reports.value = []
  page.value = 1
  hasNext.value = false
  if (key) void load()
})
onBeforeUnmount(() => { disposed = true; request++; reports.value = [] })
</script>

<template>
  <section class="reports-page">
    <header class="reports-head">
      <div>
        <h1>Laporan saya</h1>
        <p>Pantau cerita yang kamu kirim dengan identitas rahasia. Hanya laporan dari akunmu yang muncul di sini.</p>
        <AppButton to="/lapor/rahasia"><Plus :size="19" aria-hidden="true" /> Buat laporan baru</AppButton>
      </div>
      <NaruMascot :pose="1" alt="" />
    </header>
    <AppAlert v-if="!service.reporting" role="status">Pengiriman laporan belum aktif. Kamu boleh melihat langkah-langkahnya, tetapi belum dapat mengirim laporan.</AppAlert>
    <aside class="tracking-card">
      <div><h2>Pernah bercerita tanpa nama?</h2><p>Gunakan nomor laporan dan kunci akses untuk melihat perkembangan laporan tanpa nama.</p></div>
      <AppButton to="/cek-laporan" secondary>Lacak ceritamu</AppButton>
    </aside>
    <div v-if="loading" role="status" class="loading"><AppLoading /> Memuat laporan…</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load(page)" />
    <template v-else>
      <AppEmptyState v-if="!reports.length" title="Belum ada laporan" description="Jika ada sesuatu yang membuatmu merasa tidak aman, kamu boleh bercerita di sini.">
        <AppButton to="/lapor/rahasia">Buat laporan pertamamu</AppButton>
      </AppEmptyState>
      <template v-else>
        <h2 class="list-title">Riwayat laporan</h2>
        <ul class="reports-list">
          <li v-for="report in reports" :key="report.public_id" class="report-card">
            <div class="report-card-top"><strong>Laporan {{ report.report_no }}</strong><span class="report-status">{{ status(report.status) }}</span></div>
            <p>{{ description(report.status) }}</p>
            <p class="submitted">Diajukan {{ date(report.created_at) }}</p>
            <NuxtLink :to="'/laporan-saya/' + report.public_id" class="detail-link">Lihat perkembangan <span aria-hidden="true">→</span></NuxtLink>
          </li>
        </ul>
        <p v-if="notice" role="status" class="page-notice">{{ notice }}</p>
        <nav v-if="page > 1 || hasNext" class="reports-pages" aria-label="Halaman laporan">
          <AppButton v-if="page > 1" secondary @click="load(page - 1)">Sebelumnya</AppButton>
          <span>Halaman {{ page }}</span>
          <AppButton v-if="hasNext" secondary @click="load(page + 1)">Berikutnya</AppButton>
        </nav>
      </template>
    </template>
  </section>
</template>

<style scoped>
.reports-page { display:grid; gap:22px; max-width:980px; min-width:0 }
.reports-head { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:clamp(20px,4vw,32px); border-radius:24px; background:var(--color-mint) }
.reports-head h1 { font-size:clamp(28px,5vw,38px); margin:0 0 8px }
.reports-head p { font-size:16px; margin:0 0 20px; max-width:560px }
.reports-head img { width:100px; height:100px; object-fit:contain; flex:none }
.tracking-card { display:flex; justify-content:space-between; align-items:center; gap:18px; padding:20px 24px; border:1px solid #dce9e4; border-radius:22px; background:#fff }
.tracking-card h2,.list-title { font-size:21px; margin:0 0 5px }
.tracking-card p { font-size:15px; max-width:580px }
.loading { display:flex; align-items:center; gap:12px }
.reports-list { list-style:none; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; padding:0; margin:0 }
.report-card { display:grid; gap:10px; padding:20px; border-radius:20px; background:white; border:1px solid #dce9e4; min-width:0 }
.report-card-top { display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; overflow-wrap:anywhere }
.report-card p { font-size:15px; max-width:none }
.report-card .submitted { font-size:13px; color:var(--color-body) }
.report-status { background:var(--color-mint); padding:6px 10px; border-radius:12px; font-size:13px; white-space:nowrap }
.detail-link { color:var(--color-primary-dark); font-weight:850; width:max-content; max-width:100%; text-decoration:underline; text-underline-offset:3px }
.reports-pages { display:flex; gap:12px; align-items:center; justify-content:center; flex-wrap:wrap }
.page-notice { font-size:14px }
@media(max-width:680px) { .tracking-card { align-items:stretch; flex-direction:column } .reports-list { grid-template-columns:1fr } }
@media(max-width:500px) { .reports-head img { width:64px; height:64px } .reports-head { align-items:flex-start } }
</style>
