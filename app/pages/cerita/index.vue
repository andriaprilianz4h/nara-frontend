<script setup lang="ts">
import { HeartHandshake, Send, ShieldAlert, ShieldCheck } from '@lucide/vue'
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Cerita saya' })
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
const topicSchema = z.array(z.object({ code: z.string().min(1), label: z.string().min(1) }))
const storySchema = z.array(z.object({ public_id: z.string().uuid(), topic: z.string().min(1), created_at: z.string().min(1) }))
const readinessSchema = z.object({ recipient_ready: z.boolean(), topics_ready: z.boolean(), can_submit: z.boolean() })
const receiptSchema = z.object({ public_id: z.string().uuid(), topic: z.string().min(1), created_at: z.string().min(1) })
const topics = shallowRef<z.infer<typeof topicSchema>>([])
const stories = shallowRef<z.infer<typeof storySchema>>([])
const readiness = shallowRef<z.infer<typeof readinessSchema>>()
const topic = ref('')
const body = ref('')
const fieldErrors = ref<Record<string, string>>({})
const submitMessage = ref('')
const successMessage = ref('')
const uncertain = ref(false)
const submitting = ref(false)
const page = ref(1)
const hasNext = ref(false)
const loadingTopics = ref(true)
const loadingReadiness = ref(true)
const loadingHistory = ref(true)
const topicsError = ref('')
const readinessError = ref('')
const historyError = ref('')
const pageNotice = ref('')
let session = navigation.sessionKey
let request = 0
let disposed = false

const recipientReady = computed(() => readiness.value?.recipient_ready === true)
const topicsReady = computed(() => readiness.value?.topics_ready === true && topics.value.length > 0)
const canSubmit = computed(() => readiness.value?.can_submit === true && recipientReady.value && topicsReady.value)
const formEnabled = computed(() => !loadingReadiness.value && !readinessError.value && !loadingTopics.value && !topicsError.value && canSubmit.value && !submitting.value && !uncertain.value)
const validForm = computed(() => topic.value.length > 0 && topics.value.some(item => item.code === topic.value)
  && body.value.trim().length > 0 && Array.from(body.value).length <= 10000)
const submitEnabled = computed(() => formEnabled.value && validForm.value)
function topicLabel(code: string) {
  return topics.value.find(item => item.code === code)?.label ?? code
}
function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Tanggal belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(parsed)
}
async function loadTopics() {
  const current = request
  loadingTopics.value = true
  topicsError.value = ''
  try {
    const result = await api.topics()
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = topicSchema.safeParse(result.data)
    if (!parsed.success) throw new Error('Topik tidak valid')
    topics.value = parsed.data
    if (!parsed.data.length) topicsError.value = 'Belum ada topik cerita yang tersedia.'
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    topics.value = []
    if ((cause as { status?: number }).status === 401) auth.clear()
    else topicsError.value = cause instanceof Error && cause.message === 'Topik tidak valid'
      ? 'Topik cerita belum dapat dibaca.' : parseApiError(cause).message
  } finally { if (current === request) loadingTopics.value = false }
}
async function loadReadiness() {
  const current = request
  loadingReadiness.value = true
  readinessError.value = ''
  readiness.value = undefined
  try {
    const result = await api.storyReadiness()
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = readinessSchema.safeParse(result.data)
    if (!parsed.success) throw new Error('Kesiapan tidak valid')
    readiness.value = parsed.data
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else readinessError.value = cause instanceof Error && cause.message === 'Kesiapan tidak valid'
      ? 'Kesiapan layanan belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { if (current === request) loadingReadiness.value = false }
}
async function loadStories(next = 1) {
  const current = request
  loadingHistory.value = true
  historyError.value = ''
  pageNotice.value = ''
  try {
    const result = await api.stories(next)
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = storySchema.safeParse(result.data)
    if (!parsed.success) throw new Error('Riwayat tidak valid')
    if (next > 1 && !parsed.data.length) {
      hasNext.value = false
      pageNotice.value = 'Tidak ada halaman berikutnya.'
      return
    }
    stories.value = parsed.data
    page.value = next
    hasNext.value = parsed.data.length === 25
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    stories.value = []
    hasNext.value = false
    if ((cause as { status?: number }).status === 401) auth.clear()
    else historyError.value = cause instanceof Error && cause.message === 'Riwayat tidak valid'
      ? 'Riwayat cerita belum dapat dibaca.' : parseApiError(cause).message
  } finally { if (current === request) loadingHistory.value = false }
}
async function submitStory() {
  if (submitting.value || !submitEnabled.value || disposed || !session) return
  fieldErrors.value = {}
  submitMessage.value = ''
  successMessage.value = ''
  const current = request
  const selectedTopic = topic.value
  const storyBody = body.value
  submitting.value = true
  try {
    await api.csrf()
    if (disposed || current !== request || session !== navigation.sessionKey || !canSubmit.value) return
    const result = await api.createStory({ topic: selectedTopic, body: storyBody })
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = receiptSchema.safeParse(result.data)
    if (!parsed.success || parsed.data.topic !== selectedTopic) throw new Error('Konfirmasi belum lengkap')
    topic.value = ''
    body.value = ''
    successMessage.value = 'Ceritamu sudah berhasil dikirim.'
    await loadStories(1)
    void loadReadiness()
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const status = (cause as { status?: number, statusCode?: number })?.status ?? (cause as { statusCode?: number })?.statusCode
    if (status === 401) { body.value = ''; topic.value = ''; auth.clear(); return }
    if (status === 422) fieldErrors.value = parseApiError(cause).fields
    uncertain.value = !status || status === 408 || (status >= 500 && status !== 503)
      || (cause instanceof Error && cause.message === 'Konfirmasi belum lengkap')
    submitMessage.value = uncertain.value
      ? 'Status pengiriman belum dapat dipastikan. Periksa riwayat atau muat ulang halaman sebelum mencoba lagi.'
      : status === 503 ? 'Penerima cerita tidak lagi tersedia. Cerita belum terkirim.' : parseApiError(cause).message
    if (status === 503 || status === 403) void loadReadiness()
  } finally {
    if (current === request) submitting.value = false
  }
}
onMounted(() => { void loadTopics(); void loadReadiness(); void loadStories() })
watch(() => navigation.sessionKey, key => {
  request++
  session = key
  topic.value = ''
  body.value = ''
  fieldErrors.value = {}
  submitMessage.value = ''
  successMessage.value = ''
  uncertain.value = false
  topics.value = []
  readiness.value = undefined
  stories.value = []
  page.value = 1
  hasNext.value = false
  if (key) { void loadTopics(); void loadReadiness(); void loadStories() }
})
onBeforeUnmount(() => {
  disposed = true
  request++
  body.value = ''
  stories.value = []
})
</script>

<template>
  <section class="story-page">
    <header class="story-hero">
      <div><h1>Cerita saya</h1><p>Apa pun yang kamu rasakan hari ini, kamu boleh bercerita.</p></div>
      <NaruMascot :pose="1" alt="" />
    </header>
    <div class="story-info">Cerita pribadi berbeda dengan laporan resmi. Ceritamu tidak otomatis menjadi laporan perundungan.</div>
    <div class="story-grid">
      <section class="story-card" aria-labelledby="story-form-title">
        <h2 id="story-form-title">Tulis ceritamu</h2>
        <p class="card-lead">Mulai dari apa yang sedang kamu rasakan.</p>
        <div v-if="loadingReadiness" role="status"><AppLoading /> Memeriksa kesiapan layanan…</div>
        <AppErrorState v-else-if="readinessError" :description="readinessError" @retry="loadReadiness" />
        <AppAlert v-else-if="!canSubmit" role="status" class="unavailable">Layanan cerita belum dapat menerima pesan saat ini. Kamu bisa menemui guru BK atau orang dewasa yang kamu percaya.</AppAlert>
        <AppAlert v-if="successMessage" role="status">{{ successMessage }}</AppAlert>
        <AppAlert v-if="submitMessage" role="alert">{{ submitMessage }}</AppAlert>
        <div v-if="loadingTopics" role="status"><AppLoading /> Memuat topik…</div>
        <AppErrorState v-else-if="topicsError" :description="topicsError" @retry="loadTopics" />
        <form v-else class="story-form" @submit.prevent="submitStory">
          <AppSelect v-model="topic" name="topic" label="Topik cerita" placeholder="Pilih topik cerita" required searchable
            :options="topics.map(item => ({ value: item.code, label: item.label }))" :disabled="!formEnabled" :error="fieldErrors.topic" />
          <AppTextarea v-model="body" name="body" label="Isi cerita" placeholder="Hari ini aku merasa…" required
            :rows="8" description="Ceritakan sebanyak yang kamu rasa nyaman." :disabled="!formEnabled"
            :error="fieldErrors.body || (Array.from(body).length > 10000 ? 'Isi cerita maksimal 10.000 karakter.' : '')" />
          <p class="form-limit">Batas isi cerita: 10.000 karakter.</p>
          <AppButton type="submit" :disabled="!submitEnabled"><Send :size="18" aria-hidden="true" /> {{ submitting ? 'Mengirim…' : 'Kirim ceritaku' }}</AppButton>
        </form>
      </section>
      <aside class="support-cards" aria-label="Informasi dan bantuan">
        <div class="support-card mint"><h2><ShieldCheck :size="21" aria-hidden="true" /> Ceritamu dilindungi</h2><p>Hanya kamu dan konselor yang ditugaskan sesuai izin sekolah dapat membuka cerita ini.</p></div>
        <div class="support-card orange"><h2><HeartHandshake :size="21" aria-hidden="true" /> Butuh bantuan?</h2><p>Kamu bisa mengajukan konsultasi BK.</p><AppButton to="/konsultasi" secondary>Konsultasi BK</AppButton></div>
        <div class="support-card sky"><h2><ShieldAlert :size="21" aria-hidden="true" /> Mengalami perundungan?</h2><p>Jika ingin membuat laporan resmi, gunakan formulir laporan rahasia.</p><AppButton to="/lapor/rahasia" secondary>Buat laporan</AppButton></div>
      </aside>
    </div>
    <section class="story-history" aria-labelledby="story-history-title">
      <h2 id="story-history-title">Riwayat ceritaku</h2>
      <div v-if="loadingHistory" role="status"><AppLoading /> Memuat riwayat…</div>
      <AppErrorState v-else-if="historyError" :description="historyError" @retry="loadStories(page)" />
      <AppEmptyState v-else-if="!stories.length" title="Belum ada cerita" description="Cerita yang kamu kirim akan ditampilkan di sini." />
      <template v-else>
        <ul class="story-list">
          <li v-for="story in stories" :key="story.public_id" class="story-item">
            <div><strong>{{ topicLabel(story.topic) }}</strong><time :datetime="story.created_at">{{ date(story.created_at) }}</time></div>
            <NuxtLink :to="'/cerita/' + story.public_id">Lihat cerita <span aria-hidden="true">→</span></NuxtLink>
          </li>
        </ul>
        <p v-if="pageNotice" role="status">{{ pageNotice }}</p>
        <nav v-if="page > 1 || hasNext" class="story-pages" aria-label="Halaman cerita">
          <AppButton v-if="page > 1" secondary @click="loadStories(page - 1)">Sebelumnya</AppButton>
          <span>Halaman {{ page }}</span>
          <AppButton v-if="hasNext" secondary @click="loadStories(page + 1)">Berikutnya</AppButton>
        </nav>
      </template>
    </section>
  </section>
</template>

<style scoped>
.story-page { display:grid; gap:22px; max-width:1100px; min-width:0 }
.story-hero { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:clamp(20px,4vw,32px); border-radius:24px; background:var(--color-lavender) }
.story-hero h1 { font-size:clamp(28px,5vw,38px); margin:0 0 8px }
.story-hero p { font-size:17px }
.story-hero img { width:105px; height:105px; object-fit:contain; flex:none }
.story-info { padding:17px 20px; background:var(--color-sky); border-radius:18px; font-weight:750 }
.story-grid { display:grid; grid-template-columns:minmax(0,1.7fr) minmax(250px,1fr); gap:20px; align-items:start }
.story-card,.story-history { padding:clamp(18px,3vw,28px); border:1px solid #dce9e4; border-radius:24px; background:white; min-width:0 }
.story-card h2,.story-history h2 { font-size:24px; margin:0 0 6px }
.card-lead { font-size:15px; margin-bottom:18px }
.unavailable { margin-bottom:18px }
.story-form { display:grid; gap:18px; width:100%; min-width:0 }
.story-form :deep(.nf),.story-form :deep(.nf-line),.story-form :deep(.nf-control) { width:100%; min-width:0 }
.story-form :deep(.nara-select-trigger) { min-height:56px; border:2px solid #c9e4dc; border-radius:16px; padding:12px 16px; background:#fff; font-weight:750 }
.story-form :deep(.nara-select-trigger:focus-visible) { outline:3px solid #8552c0; outline-offset:3px }
.story-form :deep(textarea) { min-height:180px; resize:vertical }
.form-limit { font-size:13px; margin-top:-12px }
.support-cards { display:grid; gap:14px; min-width:0 }
.support-card { padding:20px; border-radius:22px }
.support-card h2 { display:flex; align-items:center; gap:9px; font-size:18px; margin:0 0 8px }
.support-card p { font-size:15px; margin-bottom:14px }
.support-card.mint { background:var(--color-mint) }
.support-card.orange { background:#fff0dc }
.support-card.sky { background:var(--color-sky) }
.story-list { list-style:none; display:grid; gap:12px; margin:0; padding:0 }
.story-item { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:17px; border:1px solid #dce9e4; border-radius:17px; background:var(--color-paper) }
.story-item strong,.story-item time { display:block }
.story-item time { font-size:13px; color:var(--color-body) }
.story-item a { color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:3px }
.story-pages { display:flex; justify-content:center; align-items:center; gap:12px; flex-wrap:wrap; margin-top:18px }
@media(max-width:800px) { .story-grid { grid-template-columns:1fr } .support-cards { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(max-width:600px) { .support-cards { grid-template-columns:1fr } .story-hero img { width:70px; height:70px } }
</style>
