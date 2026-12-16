<script setup lang="ts">
import { parseApiError } from '~/lib/apiErrors'
import { educationDetailSchema } from '~/lib/education'
import type { z } from 'zod'

definePageMeta({ layout: 'public' })
const route = useRoute()
const api = useApi()
const openHelp = inject<() => void>('openLandingHelp', () => {})
const detail = shallowRef<z.infer<typeof educationDetailSchema>>()
const loading = ref(true)
const error = ref('')
const notFound = ref(false)
let disposed = false
useHead({ title: computed(() => detail.value?.title || 'Materi belajar') })

function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Tanggal belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(parsed)
}
async function load() {
  loading.value = true
  error.value = ''
  notFound.value = false
  detail.value = undefined
  const id = route.params.id
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    notFound.value = true
    loading.value = false
    return
  }
  try {
    const response = await api.educationContent(id)
    if (disposed) return
    const parsed = educationDetailSchema.safeParse(response.data)
    if (!parsed.success || parsed.data.public_id.toLowerCase() !== id.toLowerCase()) throw new Error('Materi tidak lengkap')
    detail.value = parsed.data
  } catch (cause) {
    if (disposed) return
    if ((cause as { status?: number })?.status === 404) notFound.value = true
    else error.value = cause instanceof Error && cause.message === 'Materi tidak lengkap'
      ? 'Materi belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { loading.value = false }
}
onMounted(() => void load())
onBeforeUnmount(() => { disposed = true; detail.value = undefined })
</script>

<template>
  <div class="education-detail"><AppContainer>
    <NuxtLink class="detail-back" to="/belajar">← Kembali ke Ruang Belajar</NuxtLink>
    <div v-if="loading" role="status"><AppLoading /> Memuat materi...</div>
    <div v-else-if="notFound" class="detail-empty" role="alert"><h1>Materi tidak ditemukan</h1><p>Materi mungkin belum dipublikasikan atau sudah tidak tersedia.</p><AppButton to="/belajar">Lihat materi lain</AppButton></div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <article v-else-if="detail" class="detail-article">
      <div class="detail-hero"><div><span>{{ detail.category.label }}</span><h1>{{ detail.title }}</h1><time :datetime="detail.published_at">{{ date(detail.published_at) }}</time></div><NaruMascot :pose="3" alt="" /></div>
      <div class="detail-body">{{ detail.body }}</div>
      <AppAlert>Jika materi ini mengingatkanmu pada pengalaman yang sulit, kamu boleh berhenti membaca dan mencari bantuan dari orang dewasa yang kamu percaya.</AppAlert>
      <div class="detail-actions"><AppButton to="/lapor">Bercerita</AppButton><AppButton secondary to="/kenali-layanan-bk">Kenali layanan BK</AppButton><button type="button" @click="openHelp">Bantuan langsung</button></div>
    </article>
  </AppContainer></div>
</template>

<style scoped>
.education-detail { padding:28px 0 60px; background:var(--color-paper) }
.education-detail :deep(.wrap) { display:grid; gap:22px }
.detail-back { justify-self:start; color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:4px }
.detail-article { display:grid; gap:24px; max-width:920px }
.detail-hero { display:flex; justify-content:space-between; align-items:center; gap:16px; padding:clamp(22px,4vw,40px); border-radius:26px; background:var(--color-sky) }
.detail-hero span { font-size:14px; font-weight:900; color:var(--color-primary-dark) }
.detail-hero h1 { margin:10px 0; font-size:clamp(31px,5vw,52px); overflow-wrap:anywhere }
.detail-hero time { font-size:14px }
.detail-hero img { width:clamp(80px,16vw,150px) }
.detail-body { padding:clamp(20px,4vw,36px); border:1px solid #d8e9e7; border-radius:24px; background:#fff; font-size:17px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere }
.detail-actions { display:flex; align-items:center; flex-wrap:wrap; gap:12px }
.detail-actions button { color:var(--color-primary-dark); text-decoration:underline }
.detail-empty { display:grid; gap:14px; justify-items:start; padding:28px; border-radius:24px; background:#fff }
.detail-empty h1 { margin:0; font-size:32px }
@media(max-width:540px) { .detail-hero img { width:75px } .detail-actions .btn { width:100% } }
</style>
