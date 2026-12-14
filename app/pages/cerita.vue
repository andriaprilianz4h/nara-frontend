<script setup lang="ts">
import { useApi } from '~/composables/useApi'
import { useAppToast } from '~/composables/useAppToast'
import { useFormErrors } from '~/composables/useFormErrors'
import { parseApiError } from '~/lib/apiErrors'
import type { Option } from '~/lib/fields'
import { required } from '~/lib/validation'

definePageMeta({ layout: 'dashboard' })

const api = useApi()
const { toast } = useAppToast()
const { errors, clear, setIssues } = useFormErrors()

const topics = ref<Option[]>([])
const topic = ref('')
const body = ref('')
const loading = ref(false)
const saving = ref(false)
const stories = ref<Array<{ public_id: string, topic: string, body: string, created_at: string }>>([])
const historyError = ref('')

async function loadTopics() {
  try {
    const result = await api.topics()
    topics.value = (result.data ?? []).map(t => ({ label: t.label, value: t.code }))
  } catch (cause) {
    historyError.value = 'Topik penerima tidak bisa dimuat saat ini.'
  }
}

async function loadStories() {
  try {
    const result = await api.stories()
    stories.value = result.data ?? []
  } catch (cause) {
    historyError.value = 'Riwayat cerita tidak bisa dimuat saat ini.'
  }
}

function onSubmit(event: Event) {
  event.preventDefault()
  clear()
  const issues: { path: readonly PropertyKey[], message: string }[] = []
  const topicSchema = required('Topik')
  const topicResult = topicSchema.safeParse(topic.value)
  if (!topicResult.success) issues.push({ path: ['topic'], message: topicResult.error.issues[0]?.message ?? 'Topik wajib dipilih.' })
  const bodySchema = required('Isi cerita')
  const bodyResult = bodySchema.safeParse(body.value)
  if (!bodyResult.success) issues.push({ path: ['body'], message: bodyResult.error.issues[0]?.message ?? 'Isi cerita wajib diisi.' })
  if (issues.length) { setIssues(issues); return }

  saving.value = true
  api.createStory({ topic: topic.value, body: body.value }).then(result => {
    toast.value = { message: 'Cerita tersimpan.', tone: 'success' }
    topic.value = ''
    body.value = ''
    void loadStories()
  }).catch(cause => {
    const parsed = parseApiError(cause)
    if (parsed.fields && Object.keys(parsed.fields).length) setIssues(Object.entries(parsed.fields).map(([path, msg]) => ({ path: [path], message: String(msg) })))
    else toast.value = { message: parsed.message ?? 'Gagal menyimpan cerita.', tone: 'error' }
  }).finally(() => { saving.value = false })
}

onMounted(() => {
  void loadTopics()
  void loadStories()
})
</script>

<template>
  <InnerPage title="Cerita saya">
    <AppAlert>Ruang cerita terpisah dari laporan resmi. Cerita kamu tidak otomatis menjadi laporan.</AppAlert>

    <form @submit="onSubmit" class="story-form">
      <AppFormField
        label="Topik cerita"
        name="topic"
        required
        :error="errors.topic"
        :disabled="loading"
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
        :disabled="loading"
        description="Tuliskan apa yang kamu rasakan. Naru mendengarkan di sini."
      >
        <template #default="{ control }">
          <AppTextarea v-bind="control" label="Isi cerita" v-model="body" :rows="6" placeholder="Mulai dari 'Hari ini aku merasa…'" />
        </template>
      </AppFormField>

      <AppButton type="submit" :disabled="saving || loading || !topic || !body">{{ saving ? 'Mengirim…' : 'Kirim cerita' }}</AppButton>
    </form>

    <AppToast />

    <section class="story-history">
      <h2>Riwayat pribadi</h2>
      <AppEmptyState v-if="loading && stories.length === 0" title="Memuat riwayat…" description="Tunggu sebentar." />
      <AppEmptyState v-else-if="stories.length === 0 && !loading" title="Belum ada cerita" description="Mulai tulis cerita pertama kamu di atas." />
      <AppErrorState v-else-if="historyError" :description="historyError" @retry="loadStories" />
      <ul v-else class="story-list">
        <li v-for="story in stories" :key="story.public_id" class="story-item">
          <div class="story-meta">
            <span class="story-topic">{{ story.topic }}</span>
            <span class="story-time">{{ new Date(story.created_at).toLocaleDateString('id-ID') }}</span>
          </div>
          <p class="story-body">{{ story.body }}</p>
        </li>
      </ul>
    </section>
  </InnerPage>
</template>

<style scoped>
.story-form { display: grid; gap: 16px; max-width: 420px; margin: 0 auto 24px; }
.story-history { max-width: 640px; margin: 0 auto; }
.story-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.story-item { border: 1px solid #d7e3de; border-radius: 14px; padding: 14px 16px; background: #fbfcfd; }
.story-meta { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--color-body); margin-bottom: 6px; }
.story-topic { font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-heading); }
.story-body { margin: 0; font-size: 15px; line-height: 1.6; white-space: pre-wrap; }
</style>