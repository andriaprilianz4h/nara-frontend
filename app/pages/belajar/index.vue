<script setup lang="ts">
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { educationCategorySchema, educationContentSchema, type EducationContent } from '~/lib/education'

definePageMeta({ layout: 'public' })
useHead({ title: 'Ruang Belajar' })
const api = useApi()
const route = useRoute()
const openHelp = inject<() => void>('openLandingHelp', () => {})
const categories = shallowRef<z.infer<typeof educationCategorySchema>[]>([])
const contents = shallowRef<EducationContent[]>([])
const category = ref('')
const search = ref(typeof route.query.search === 'string' ? route.query.search.slice(0, 100) : '')
const page = ref(1)
const hasMore = ref(false)
const loading = ref(true)
const categoryError = ref('')
const error = ref('')
const listSchema = z.array(educationContentSchema)
const metaSchema = z.object({ page: z.number().int().positive(), has_more: z.boolean() })
let controller: AbortController | undefined
let request = 0
let timer: ReturnType<typeof setTimeout> | undefined
let disposed = false

async function loadCategories() {
  categoryError.value = ''
  try {
    const response = await api.educationCategories()
    if (disposed) return
    const parsed = z.array(educationCategorySchema).safeParse(response.data)
    if (!parsed.success) throw new Error('Kategori tidak lengkap')
    categories.value = parsed.data
    const requested = typeof route.query.category === 'string' ? route.query.category : ''
    if (parsed.data.some(item => item.code === requested)) category.value = requested
  } catch (cause) {
    if (!disposed) categoryError.value = cause instanceof Error && cause.message === 'Kategori tidak lengkap'
      ? 'Kategori belum dapat dibaca.' : parseApiError(cause).message
  }
}

async function loadContents(next = 1) {
  controller?.abort()
  controller = new AbortController()
  const current = ++request
  loading.value = true
  error.value = ''
  contents.value = []
  try {
    const response = await api.educationContents({
      ...(category.value ? { category: category.value } : {}),
      ...(search.value.trim() ? { search: search.value.trim() } : {}),
      page: next
    }, controller.signal)
    if (disposed || current !== request) return
    const parsed = listSchema.safeParse(response.data)
    const meta = metaSchema.safeParse(response.meta)
    if (!parsed.success || !meta.success || meta.data.page !== next) throw new Error('Daftar tidak lengkap')
    contents.value = parsed.data
    page.value = next
    hasMore.value = meta.data.has_more
  } catch (cause) {
    if (disposed || current !== request) return
    error.value = cause instanceof Error && cause.message === 'Daftar tidak lengkap'
      ? 'Materi belum dapat dibaca. Coba lagi.' : parseApiError(cause).message
  } finally {
    if (current === request) loading.value = false
  }
}
function chooseCategory(code: string) {
  category.value = code
  void loadContents(1)
}
watch(search, () => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => void loadContents(1), 350)
})
onMounted(async () => { await loadCategories(); await loadContents() })
onBeforeUnmount(() => { disposed = true; request++; controller?.abort(); if (timer) clearTimeout(timer) })
</script>

<template>
  <div class="education-hub">
    <AppContainer>
      <section class="education-hero"><div><span class="education-eyebrow"><AppIcon name="BookOpen" :size="18" /> Ruang Belajar NARA</span><h1>Kenali, pahami, dan saling menjaga.</h1><p>Temukan pengetahuan baru untuk menciptakan sekolah yang aman dan menyenangkan.</p></div><NaruMascot :pose="3" alt="" /></section>
      <section id="kategori" class="education-section" aria-labelledby="education-list-title">
        <div class="education-section-head"><div><h2 id="education-list-title">Jelajahi materi</h2><p>Pilih topik atau cari judul yang ingin kamu baca.</p></div><NuxtLink to="/belajar/faq" class="education-link">Tanya jawab <AppIcon name="ChevronRight" :size="18" /></NuxtLink></div>
        <AppInput v-model="search" name="search" label="Cari judul materi" type="search" placeholder="Cari materi..." />
        <AppAlert v-if="categoryError" role="alert">{{ categoryError }} <button type="button" class="education-retry" @click="loadCategories">Coba lagi</button></AppAlert>
        <div v-if="categories.length" class="education-filters" role="group" aria-label="Filter kategori">
          <button type="button" :aria-pressed="category === ''" @click="chooseCategory('')">Semua</button>
          <button v-for="item in categories" :key="item.public_id" type="button" :aria-pressed="category === item.code" @click="chooseCategory(item.code)">{{ item.label }}</button>
        </div>
        <div v-if="loading" role="status" class="education-loading"><AppLoading /> Memuat materi...</div>
        <AppErrorState v-else-if="error" :description="error" @retry="loadContents(page)" />
        <AppEmptyState v-else-if="!contents.length" title="Belum ada materi yang tersedia" description="Kamu tetap dapat mencari bantuan melalui layanan NARA lainnya." />
        <div v-else class="education-grid"><EducationContentCard v-for="item in contents" :key="item.public_id" :item="item" /></div>
        <nav v-if="!loading && !error && (page > 1 || hasMore)" class="education-pagination" aria-label="Halaman materi">
          <AppButton v-if="page > 1" secondary @click="loadContents(page - 1)">Sebelumnya</AppButton><span>Halaman {{ page }}</span><AppButton v-if="hasMore" secondary @click="loadContents(page + 1)">Berikutnya</AppButton>
        </nav>
      </section>
      <section class="education-shortcuts" aria-label="Jalur belajar lain">
        <NuxtLink to="/belajar/faq"><AppIcon name="MessagesSquare" :size="28" /><strong>Tanya jawab</strong><span>Temukan jawaban dari sekolah.</span></NuxtLink>
        <div><AppIcon name="CirclePlay" :size="28" /><strong>Video dan infografis</strong><span>Media edukasi belum tersedia.</span></div>
      </section>
      <AppAlert>Butuh bantuan sekarang? Temui orang dewasa yang kamu percaya atau <button type="button" class="education-retry" @click="openHelp">lihat bantuan langsung</button>.</AppAlert>
    </AppContainer>
  </div>
</template>

<style scoped>
.education-hub { padding:24px 0 56px; background:var(--color-paper) }
.education-hub :deep(.wrap) { display:grid; gap:28px }
.education-hero { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:clamp(24px,5vw,48px); border-radius:28px; background:var(--color-sky) }
.education-hero h1 { margin:12px 0; font-size:clamp(34px,5vw,58px); max-width:16ch }
.education-hero p { font-size:17px; max-width:50ch }
.education-hero img { width:clamp(95px,20vw,220px); height:auto }
.education-eyebrow { display:inline-flex; align-items:center; gap:8px; color:var(--color-primary-dark); font-size:14px; font-weight:900 }
.education-section { display:grid; gap:18px }
.education-section-head { display:flex; justify-content:space-between; align-items:end; flex-wrap:wrap; gap:12px }
.education-section h2 { margin:0; font-size:clamp(28px,4vw,36px) }
.education-section p { font-size:16px }
.education-link { display:inline-flex; align-items:center; gap:5px; color:var(--color-primary-dark); text-decoration:underline }
.education-retry { color:var(--color-primary-dark); text-decoration:underline }
.education-filters { display:flex; flex-wrap:wrap; gap:9px }
.education-filters button { padding:9px 14px; border:1px solid #bfddd9; border-radius:14px; background:#fff; font-size:14px }
.education-filters button[aria-pressed=true] { background:var(--color-primary); color:#fff }
.education-loading { display:flex; align-items:center; gap:10px }
.education-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px }
.education-pagination { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:12px }
.education-shortcuts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px }
.education-shortcuts > * { display:grid; gap:6px; padding:20px; border-radius:20px; background:var(--color-lavender) }
.education-shortcuts > :first-child { background:var(--color-mint) }
.education-shortcuts strong { font-size:19px }
.education-shortcuts span { font-size:14px }
@media(max-width:800px) { .education-grid { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(max-width:540px) { .education-hero { align-items:start } .education-hero img { width:78px } .education-grid,.education-shortcuts { grid-template-columns:1fr } }
</style>
