<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Laporan saya' })
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
let session = navigation.sessionKey
const schema = z.array(z.object({ public_id: z.string().uuid(), report_no: z.string().min(1), status: z.string().min(1), created_at: z.string().min(1) }))
const reports = shallowRef<z.infer<typeof schema>>([])
const page = ref(1)
const loading = ref(true)
const error = ref('')
let disposed = false
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Tanggal belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(parsed)
}
function status(value: string) {
  return ({ SUBMITTED: 'Diterima', IN_REVIEW: 'Sedang ditinjau', CLOSED: 'Selesai' } as Record<string, string>)[value] ?? 'Status diperbarui'
}
async function load(next = 1) {
  loading.value = true
  error.value = ''
  reports.value = []
  try {
    const result = await api.ownReports(next)
    if (disposed || session !== navigation.sessionKey) return
    const parsed = schema.safeParse(result.data)
    if (!parsed.success) throw new Error('Riwayat tidak lengkap')
    page.value = next
    reports.value = parsed.data
  } catch (cause) {
    if (disposed || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else error.value = cause instanceof Error && cause.message === 'Riwayat tidak lengkap'
      ? 'Riwayat belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { loading.value = false }
}
onMounted(() => void load())
watch(() => navigation.sessionKey, key => {
  reports.value = []
  if (key) { session = key; void load(1) }
})
onBeforeUnmount(() => { disposed = true; reports.value = [] })
</script>

<template>
  <section class="reports-page">
    <div class="reports-head"><div><h1>Laporan saya</h1><p>Hanya laporan Identitas Rahasia dari akunmu yang ditampilkan di sini.</p></div><NaruMascot :pose="1" alt="" /></div>
    <AppAlert>Laporan Tanpa Nama diperiksa dengan nomor dan kunci melalui <NuxtLink to="/cek-laporan">Cek Laporan</NuxtLink>.</AppAlert>
    <div v-if="loading" role="status"><AppLoading /> Memuat laporan…</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load(page)" />
    <AppEmptyState v-else-if="!reports.length" title="Belum ada laporan" description="Laporan rahasia milik akun ini akan muncul di sini." />
    <ul v-else class="reports-list"><li v-for="report in reports" :key="report.public_id">
      <NuxtLink :to="'/laporan-saya/' + report.public_id"><span><strong>Laporan {{ report.report_no }}</strong><small>{{ date(report.created_at) }}</small></span><span class="report-status">{{ status(report.status) }}</span></NuxtLink>
    </li></ul>
    <nav class="reports-pages" aria-label="Halaman laporan"><AppButton v-if="page > 1" secondary @click="load(page - 1)">Sebelumnya</AppButton><span>Halaman {{ page }}</span><AppButton v-if="reports.length === 25" secondary @click="load(page + 1)">Berikutnya</AppButton></nav>
  </section>
</template>

<style scoped>
.reports-page { display:grid; gap:22px; max-width:980px }
.reports-head { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:22px; border-radius:24px; background:var(--color-mint) }
.reports-head h1 { font-size:clamp(28px,5vw,38px); margin:0 0 8px }
.reports-head p { font-size:15px }
.reports-head img { width:90px; height:90px; object-fit:contain }
.reports-list { list-style:none; display:grid; gap:12px; padding:0; margin:0 }
.reports-list a { display:flex; justify-content:space-between; gap:12px; align-items:center; padding:18px; border-radius:18px; background:white; border:1px solid #dce9e4 }
.reports-list small { display:block; font-size:13px; color:var(--color-body) }
.report-status { background:var(--color-mint); padding:6px 10px; border-radius:12px; font-size:13px }
.reports-pages { display:flex; gap:12px; align-items:center; justify-content:center }
@media(max-width:500px) { .reports-head img { width:64px; height:64px } .reports-list a { flex-wrap:wrap } }
</style>
