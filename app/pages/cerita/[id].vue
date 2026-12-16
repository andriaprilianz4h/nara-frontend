<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'

definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Detail cerita saya' })
const route = useRoute()
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
const schema = z.object({ public_id: z.string().uuid(), topic: z.string().min(1), body: z.string(), created_at: z.string().min(1) })
const story = shallowRef<z.infer<typeof schema>>()
const loading = ref(true)
const error = ref('')
let session = navigation.sessionKey
let request = 0
let disposed = false

function date(value: string) {
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 'Tanggal belum tersedia' : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(parsed)
}
async function load() {
  const current = ++request
  loading.value = true
  error.value = ''
  story.value = undefined
  const id = z.string().uuid().safeParse(route.params.id)
  if (!id.success) { error.value = 'Tautan cerita tidak valid.'; loading.value = false; return }
  try {
    const result = await api.story(id.data)
    if (disposed || current !== request || session !== navigation.sessionKey) return
    const parsed = schema.safeParse(result.data)
    if (!parsed.success || parsed.data.public_id !== id.data) throw new Error('Cerita tidak lengkap')
    story.value = parsed.data
  } catch (cause) {
    if (disposed || current !== request || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else error.value = cause instanceof Error && cause.message === 'Cerita tidak lengkap'
      ? 'Cerita belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { if (current === request) loading.value = false }
}
onMounted(() => void load())
watch(() => navigation.sessionKey, key => {
  request++
  session = key
  story.value = undefined
  if (key) void load()
})
onBeforeUnmount(() => { disposed = true; request++; story.value = undefined })
</script>

<template>
  <section class="story-detail">
    <NuxtLink to="/cerita">← Kembali ke Cerita saya</NuxtLink>
    <h1>Detail ceritaku</h1>
    <div v-if="loading" role="status"><AppLoading /> Memuat cerita…</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <article v-else-if="story" class="detail-card">
      <h2>{{ story.topic }}</h2>
      <time :datetime="story.created_at">Dikirim {{ date(story.created_at) }}</time>
      <p>{{ story.body }}</p>
    </article>
    <AppAlert>Jika kamu membutuhkan bantuan langsung, temui orang dewasa yang kamu percaya atau ajukan konsultasi BK.</AppAlert>
    <AppButton to="/konsultasi" secondary>Konsultasi BK</AppButton>
  </section>
</template>

<style scoped>
.story-detail { display:grid; gap:20px; max-width:850px; min-width:0 }
.story-detail h1 { font-size:clamp(28px,5vw,40px); margin:0 }
.story-detail > a:first-child { color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:3px }
.detail-card { background:white; border:1px solid #dce9e4; border-radius:22px; padding:clamp(20px,4vw,32px); min-width:0 }
.detail-card h2 { font-size:24px; margin:0 0 4px }
.detail-card time { display:block; color:var(--color-body); font-size:14px; margin-bottom:20px }
.detail-card p { max-width:none; white-space:pre-wrap; overflow-wrap:anywhere }
.story-detail > .btn { width:max-content; max-width:100% }
</style>
