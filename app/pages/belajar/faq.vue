<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { educationFaqSchema } from '~/lib/education'

definePageMeta({ layout: 'public' })
useHead({ title: 'Tanya jawab' })
const api = useApi()
const openHelp = inject<() => void>('openLandingHelp', () => {})
const faqs = shallowRef<z.infer<typeof educationFaqSchema>[]>([])
const query = ref('')
const open = ref<string[]>([])
const loading = ref(true)
const error = ref('')
let disposed = false
const visible = computed(() => faqs.value.filter(item => item.question.toLocaleLowerCase('id-ID').includes(query.value.trim().toLocaleLowerCase('id-ID'))))
function toggle(id: string) {
  open.value = open.value.includes(id) ? open.value.filter(item => item !== id) : [...open.value, id]
}
async function load() {
  loading.value = true
  error.value = ''
  faqs.value = []
  try {
    const response = await api.educationFaqs()
    if (disposed) return
    const parsed = z.array(educationFaqSchema).safeParse(response.data)
    if (!parsed.success) throw new Error('Tanya jawab tidak lengkap')
    faqs.value = parsed.data
  } catch (cause) {
    if (!disposed) error.value = cause instanceof Error && cause.message === 'Tanya jawab tidak lengkap'
      ? 'Tanya jawab belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally { loading.value = false }
}
onMounted(() => void load())
onBeforeUnmount(() => { disposed = true; faqs.value = []; open.value = [] })
</script>

<template>
  <div class="faq-page"><AppContainer>
    <NuxtLink to="/belajar" class="faq-back">← Kembali ke Ruang Belajar</NuxtLink>
    <section class="faq-hero"><div><span><AppIcon name="MessagesSquare" :size="18" /> Tanya jawab NARA</span><h1>Pertanyaan yang sering muncul.</h1><p>Temukan jawaban dari informasi yang disediakan sekolah.</p></div><NaruMascot :pose="3" alt="" /></section>
    <AppInput v-model="query" name="faq-search" label="Cari pertanyaan" type="search" placeholder="Cari pertanyaan..." />
    <div v-if="loading" role="status"><AppLoading /> Memuat tanya jawab...</div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <AppEmptyState v-else-if="!visible.length" title="Belum ada jawaban yang sesuai" description="Coba kata lain atau minta bantuan langsung." />
    <div v-else class="faq-list"><section v-for="item in visible" :key="item.public_id" class="faq-item">
      <h2><button type="button" :aria-expanded="open.includes(item.public_id)" :aria-controls="'answer-' + item.public_id" @click="toggle(item.public_id)">{{ item.question }}<AppIcon name="ChevronRight" :size="20" /></button></h2>
      <div v-show="open.includes(item.public_id)" :id="'answer-' + item.public_id" class="faq-answer">{{ item.answer }}</div>
    </section></div>
    <AppAlert>Belum menemukan jawaban? <button type="button" class="faq-help" @click="openHelp">Bantuan langsung</button> tersedia sebagai panduan mencari orang dewasa yang dapat kamu percaya.</AppAlert>
  </AppContainer></div>
</template>

<style scoped>
.faq-page { padding:28px 0 60px; background:var(--color-paper) }
.faq-page :deep(.wrap) { display:grid; gap:22px }
.faq-back { justify-self:start; color:var(--color-primary-dark); text-decoration:underline; text-underline-offset:4px }
.faq-hero { display:flex; justify-content:space-between; align-items:center; gap:18px; padding:clamp(22px,4vw,40px); border-radius:26px; background:#fff0d8 }
.faq-hero span { display:inline-flex; align-items:center; gap:7px; font-size:14px; font-weight:900 }
.faq-hero h1 { margin:12px 0; font-size:clamp(31px,5vw,48px) }
.faq-hero p { font-size:16px }
.faq-hero img { width:clamp(80px,16vw,150px) }
.faq-list { display:grid; gap:12px; max-width:920px }
.faq-item { border:1px solid #e7d5ba; border-radius:18px; background:#fff; overflow:hidden }
.faq-item h2 { margin:0; font-size:18px }
.faq-item button { display:flex; align-items:center; justify-content:space-between; gap:12px; width:100%; padding:18px; text-align:left; font-size:18px }
.faq-item button[aria-expanded=true] { background:#fff6e8 }
.faq-item button[aria-expanded=true] :deep(svg) { transform:rotate(90deg) }
.faq-answer { padding:0 18px 18px; white-space:pre-wrap; overflow-wrap:anywhere; font-size:16px; line-height:1.6 }
.faq-help { color:var(--color-primary-dark); text-decoration:underline }
@media(max-width:540px) { .faq-hero img { width:76px } }
</style>
