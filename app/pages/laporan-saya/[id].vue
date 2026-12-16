<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Status laporan saya' })
const route = useRoute()
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
let session = navigation.sessionKey
let request = 0
const uuid = z.string().uuid()
const schema = z.object({ report_no: z.string().min(1), status: z.string().min(1), timeline: z.array(z.object({ status: z.string(), message: z.string().nullable(), created_at: z.string() })) })
const report = shallowRef<z.infer<typeof schema>>()
const loading = ref(true)
const error = ref('')
let disposed = false
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Waktu belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(parsed)
}
function status(value: string) {
  return ({ SUBMITTED: 'Diterima', IN_REVIEW: 'Sedang ditinjau', CLOSED: 'Selesai' } as Record<string, string>)[value] ?? 'Status diperbarui'
}
async function load() {
  const current = ++request
  loading.value = true
  error.value = ''
  report.value = undefined
  const id = uuid.safeParse(route.params.id)
  if (!id.success) { error.value = 'Tautan laporan tidak valid.'; loading.value = false; return }
  try {
    const response = await api.ownReport(id.data)
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = schema.safeParse(response.data)
    if (!parsed.success) throw new Error('Status tidak lengkap')
    report.value = parsed.data
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else error.value = cause instanceof Error && cause.message === 'Status tidak lengkap'
      ? 'Status belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { if (current === request) loading.value = false }
}
onMounted(() => void load())
watch(() => navigation.sessionKey, key => {
  request++
  session = key
  report.value = undefined
  if (key) void load()
})
onBeforeUnmount(() => { disposed = true; request++; report.value = undefined })
</script>

<template>
  <section class="report-detail">
    <NuxtLink to="/laporan-saya">← Kembali ke Laporan saya</NuxtLink>
    <h1>Status laporan saya</h1>
    <div v-if="loading" role="status"><AppLoading /> Memuat status…</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <template v-else-if="report">
      <div class="report-summary"><strong>Laporan {{ report.report_no }}</strong><span>{{ status(report.status) }}</span></div>
      <AppAlert>Jika kamu sedang dalam bahaya, segera temui orang dewasa yang kamu percaya. Jangan menunggu laporan diproses.</AppAlert>
      <h2>Perkembangan</h2>
      <AppEmptyState v-if="!report.timeline.length" title="Belum ada perkembangan" description="Periksa kembali nanti." />
      <ol v-else class="timeline"><li v-for="(event, index) in report.timeline" :key="index"><strong>{{ status(event.status) }}</strong><time :datetime="event.created_at">{{ date(event.created_at) }}</time><p v-if="event.message">{{ event.message }}</p></li></ol>
    </template>
  </section>
</template>

<style scoped>
.report-detail { display:grid; gap:20px; max-width:850px }
.report-detail h1 { font-size:clamp(28px,5vw,40px); margin:0 }
.report-summary { display:flex; gap:16px; justify-content:space-between; padding:24px; background:var(--color-mint); border-radius:22px }
.timeline { list-style:none; display:grid; gap:16px; margin:0; padding:0 }
.timeline li { border-left:4px solid var(--color-primary); background:white; border-radius:0 16px 16px 0; padding:14px 18px }
.timeline time { display:block; color:var(--color-body); font-size:13px }
.timeline p { max-width:none; white-space:pre-wrap }
</style>
