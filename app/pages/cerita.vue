<script setup lang="ts">
import { useApi } from '~/composables/useApi'
import { useAppToast } from '~/composables/useAppToast'
import { useFormErrors } from '~/composables/useFormErrors'
import { parseApiError } from '~/lib/apiErrors'
import type { Option } from '~/lib/fields'
import { required } from '~/lib/validation'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })

const api = useApi()
const { toast } = useAppToast()
const { errors, clear, setIssues } = useFormErrors()

const topics = ref<Option[]>([])
const topic = ref('')
const body = ref('')
const saving = ref(false)
const stories = ref<Array<{ public_id: string, topic: string, created_at: string }>>([])
const historyError = ref('')
const topicsError = ref('')
const loadingHistory = ref(true)
const loadingTopics = ref(true)
const auth = useAuth()
const navigation = useNavigation()
const sessionKey = navigation.sessionKey
const recipient = ref('')
let disposed = false

async function loadTopics() {
  loadingTopics.value = true
  topicsError.value = ''
  topics.value = []
  recipient.value = ''
  try {
    const result = await api.topics()
    if (disposed || sessionKey !== navigation.sessionKey) return
    if (!Array.isArray(result.data)) throw new Error('Topik tidak valid')
    topics.value = result.data.filter(t => typeof t.code === 'string' && typeof t.label === 'string')
      .map(t => ({ label: t.label, value: t.code }))
    if (!topics.value.length) topicsError.value = 'Belum ada topik cerita yang tersedia.'
    const first = result as unknown as { recipient?: { name?: string } }
    if (typeof first.recipient?.name === 'string') recipient.value = first.recipient.name
  } catch (cause) {
    if (disposed || sessionKey !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    topicsError.value = parseApiError(cause).message
  } finally {
    loadingTopics.value = false
  }
}

async function loadStories() {
  loadingHistory.value = true
  historyError.value = ''
  stories.value = []
  try {
    const result = await api.stories()
    if (disposed || sessionKey !== navigation.sessionKey) return
    if (!Array.isArray(result.data)) throw new Error('Riwayat tidak valid')
    stories.value = result.data.filter(s => typeof s.public_id === 'string' && typeof s.topic === 'string' && typeof s.created_at === 'string')
      .map(s => ({ public_id: s.public_id, topic: s.topic, created_at: s.created_at }))
  } catch (cause) {
    if (disposed || sessionKey !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    historyError.value = parseApiError(cause).message
  } finally {
    loadingHistory.value = false
  }
}

function onSubmit(event: Event) {
  event.preventDefault()
  clear()
  const issues: { path: readonly PropertyKey[], message: string }[] = []
  const topicSchema = required('Topik')
  const topicResult = topicSchema.safeParse(topic.value)
  if (!topicResult.success) issues.push({ path: ['topic'], message: topicResult.error.issues[0]?.message ?? 'Topik wajib dipilih.' })
  else if (!topics.value.some(t => t.value === topic.value)) issues.push({ path: ['topic'], message: 'Pilih topik yang tersedia.' })
  const bodySchema = required('Isi cerita')
  const bodyResult = bodySchema.safeParse(body.value)
  if (!bodyResult.success) issues.push({ path: ['body'], message: bodyResult.error.issues[0]?.message ?? 'Isi cerita wajib diisi.' })
  if (issues.length) { setIssues(issues); return }
  if (saving.value || !recipient.value) return

  saving.value = true
  api.csrf().then(() => api.createStory({ topic: topic.value, body: body.value })).then(result => {
    if (disposed || sessionKey !== navigation.sessionKey) return
    if (result.data?.topic !== topic.value) throw new Error('Cerita belum terkonfirmasi')
    toast.value = { message: 'Cerita tersimpan.', tone: 'success' }
    topic.value = ''
    body.value = ''
    void loadStories()
  }).catch(cause => {
    if (disposed || sessionKey !== navigation.sessionKey) return
    const parsed = parseApiError(cause)
    if (parsed.fields && Object.keys(parsed.fields).length) setIssues(Object.entries(parsed.fields).map(([path, msg]) => ({ path: [path], message: String(msg) })))
    else toast.value = { message: parsed.message ?? 'Gagal menyimpan cerita.', tone: 'error' }
  }).finally(() => { saving.value = false })
}

onMounted(() => {
  void loadTopics()
  void loadStories()
})
onBeforeUnmount(() => {
  disposed = true
  body.value = ''
  stories.value = []
})
</script>

<template>
  <InnerPage title="Cerita saya">
    <AppAlert>Ruang cerita terpisah dari laporan resmi. Cerita kamu tidak otomatis menjadi laporan.</AppAlert>
    <div class="story-intro"><NaruMascot :pose="1" alt="Naru mendengarkan" /><p>Kamu boleh bercerita dengan tenang. Hanya petugas yang ditunjuk sekolah yang dapat menindaklanjuti ceritamu.</p></div>
    <div v-if="loadingTopics" role="status"><AppLoading /> Memuat topik dan penerima…</div>
    <AppErrorState v-else-if="topicsError" :description="topicsError" @retry="loadTopics" />
    <AppAlert v-else-if="!recipient" role="alert">Penerima belum tersedia. Pengiriman cerita belum dapat dilakukan. Kamu bisa menemui guru BK atau orang dewasa yang kamu percaya.</AppAlert>
    <AppAlert v-else>Penerima cerita kamu adalah {{ recipient }}.</AppAlert>

    <form @submit="onSubmit" class="story-form">
      <AppFormField
        label="Topik cerita"
        name="topic"
        required
        :error="errors.topic"
        :disabled="loadingTopics || !recipient"
      >
        <template #default="{ control }">
          <AppSelect v-bind="control" label="Topik cerita" v-model="topic" :options="topics" placeholder="Pilih topik" />
        </template>
      </AppFormField>

      <AppFormField
        label="Isi cerita"
        name="body"
        required
        :error="errors.body"
        :disabled="loadingTopics || !recipient"
        description="Tuliskan apa yang kamu rasakan. Naru mendengarkan di sini."
      >
        <template #default="{ control }">
          <AppTextarea v-bind="control" label="Isi cerita" v-model="body" :rows="6" placeholder="Mulai dari 'Hari ini aku merasa…'" />
        </template>
      </AppFormField>

      <AppButton type="submit" :disabled="saving || loadingTopics || !recipient || !topic || !body">{{ saving ? 'Mengirim…' : 'Kirim cerita' }}</AppButton>
    </form>

    <AppToast />

    <section class="story-history">
      <h2>Riwayat pribadi</h2>
      <div v-if="loadingHistory" role="status"><AppLoading /> Memuat riwayat…</div>
      <AppErrorState v-else-if="historyError" :description="historyError" @retry="loadStories" />
      <AppEmptyState v-else-if="stories.length === 0" title="Belum ada cerita" description="Riwayat cerita pribadimu masih kosong." />
      <ul v-else class="story-list">
        <li v-for="story in stories" :key="story.public_id" class="story-item">
          <div class="story-meta">
            <span class="story-topic">{{ story.topic }}</span>
            <span class="story-time">{{ new Date(story.created_at).toLocaleDateString('id-ID') }}</span>
          </div>
        </li>
      </ul>
    </section>
  </InnerPage>
</template>

<style scoped>
.story-form { display: grid; gap: 16px; max-width: 420px; margin: 0 auto 24px; }
.story-intro { display:flex; align-items:center; gap:16px; max-width:640px; margin:20px auto; padding:16px; border-radius:20px; background:var(--color-mint) }
.story-intro img { width:90px; height:90px; object-fit:contain }
.story-history { max-width: 640px; margin: 0 auto; }
.story-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.story-item { border: 1px solid #d7e3de; border-radius: 14px; padding: 14px 16px; background: #fbfcfd; }
.story-meta { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--color-body); margin-bottom: 6px; }
.story-topic { font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-heading); }
</style>
