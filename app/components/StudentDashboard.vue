<script setup lang="ts">
import { ArrowRight, BookOpen, ChevronRight, CircleHelp, Eye, EyeOff, MessageCircleHeart, MessagesSquare, ShieldCheck } from '@lucide/vue'
import { z } from 'zod'
import { parseApiError } from '~/lib/apiErrors'
import { useService } from '~/stores/service'

const count = z.number().int().nonnegative()
const schema = z.object({
  profile: z.object({ public_id: z.string().uuid(), full_name: z.string().trim().min(1) }),
  confidential_reports: count,
  stories: count,
  pending_consultations: count
})
const api = useApi()
const auth = useAuth()
const navigation = useNavigation()
const session = navigation.sessionKey
const service = useService()
const data = shallowRef<z.infer<typeof schema>>()
const loading = ref(true)
const error = ref('')
const mood = ref('')
const visible = ref(false)
const help = useTemplateRef('help')
const tips = useTemplateRef('tips')
const moods = [['😄', 'Senang'], ['😌', 'Tenang'], ['😐', 'Biasa'], ['😢', 'Sedih'], ['😠', 'Marah']] as const
const links = [
  { title: 'Bercerita', subtitle: 'Bagikan perasaanmu', icon: MessageCircleHeart, to: '/bercerita' },
  { title: 'Konsultasi BK', subtitle: 'Bicara dengan guru BK', icon: MessagesSquare, to: '/konsultasi-saya' },
  { title: 'Ruang belajar', subtitle: 'Temukan tips untukmu', icon: BookOpen, to: '/belajar' }
]
const empty = computed(() => data.value && !data.value.stories && !data.value.pending_consultations && !data.value.confidential_reports)
let disposed = false
async function load() {
  loading.value = true
  visible.value = false
  error.value = ''
  data.value = undefined
  try {
    const response = await api.studentDashboard()
    if (disposed || session !== navigation.sessionKey) return
    const parsed = schema.safeParse(response?.data)
    if (parsed.success) data.value = parsed.data
    else error.value = 'Ringkasan belum lengkap. Coba muat kembali.'
  } catch (cause) {
    if (disposed || session !== navigation.sessionKey) return
    if ((cause as { status?: number }).status === 401) auth.clear()
    else error.value = parseApiError(cause).message
  } finally {
    loading.value = false
  }
}
function hide() {
  visible.value = false
  mood.value = ''
}
onMounted(() => {
  document.addEventListener('visibilitychange', hide)
  void load()
})
onBeforeUnmount(() => {
  disposed = true
  document.removeEventListener('visibilitychange', hide)
})
</script>

<template>
  <div class="student">
    <div v-if="loading" role="status"><span class="sr-only">Memuat dashboard siswa…</span><AppSkeleton :rows="4" /></div>
    <AppErrorState v-else-if="error" :description="error" @retry="load" />
    <template v-else-if="data">
      <div class="pair">
        <section class="greeting">
          <div>
            <h1>Hai, {{ data.profile.full_name.split(/\s+/)[0] }}!</h1>
            <p>Aku Naru. Kalau ada yang membuatmu tidak nyaman, kamu bisa mulai dari sini.</p>
            <NuxtLink v-if="service.reporting" class="cta" to="/lapor">Mulai melapor <ArrowRight :size="20" /></NuxtLink>
            <button v-else class="cta" type="button" @click="help?.open()">Cari bantuan <ArrowRight :size="20" /></button>
          </div>
          <NaruMascot :pose="2" />
        </section>
        <section class="student-panel feelings" aria-labelledby="feelings-title">
          <h2 id="feelings-title">Bagaimana perasaanmu hari ini?</h2>
          <div class="choices">
            <button v-for="[emoji, label] in moods" :key="label" type="button" :aria-pressed="mood === label"
              @click="mood = mood === label ? '' : label"><span aria-hidden="true">{{ emoji }}</span>{{ label }}</button>
          </div>
          <p>Pilihanmu hanya terlihat di layar ini.</p>
        </section>
      </div>
      <section>
        <h2>Ruang untukmu</h2>
        <div class="shortcuts">
          <NuxtLink v-for="link in links" :key="link.to" :to="link.to">
            <span><component :is="link.icon" aria-hidden="true" /></span>
            <div>{{ link.title }}<p>{{ link.subtitle }}</p></div>
            <ChevronRight :size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </section>
      <div class="pair">
        <section class="student-panel activity">
          <div class="activity-title">
            <h2>Aktivitasku</h2>
            <button v-if="!empty" type="button" :aria-expanded="visible" aria-controls="counts" @click="visible = !visible">
              <component :is="visible ? EyeOff : Eye" :size="18" aria-hidden="true" />{{ visible ? 'Sembunyikan' : 'Lihat jumlah' }}
            </button>
          </div>
          <p v-if="empty" role="status">Belum ada aktivitas</p>
          <div v-else id="counts">
            <div>Laporan saya <strong>{{ visible ? data.confidential_reports : '••' }}</strong></div>
            <div>Cerita saya <strong>{{ visible ? data.stories : '••' }}</strong></div>
            <div>Konsultasi menunggu <strong>{{ visible ? data.pending_consultations : '••' }}</strong></div>
          </div>
          <p>Isi laporan dan cerita tetap tersembunyi.</p>
        </section>
        <section class="reading">
          <strong>BACAAN PILIHAN</strong>
          <h2>Cara menemani teman yang sedang sedih</h2>
          <button type="button" @click="tips?.open()">Baca tips <ArrowRight :size="17" /></button>
          <NaruMascot :pose="3" />
        </section>
      </div>
    </template>
    <div class="safety">
      <ShieldCheck :size="20" aria-hidden="true" />
      <p>Jika kamu dalam bahaya, segera minta bantuan orang dewasa yang kamu percaya.</p>
      <button type="button" @click="help?.open()"><CircleHelp :size="17" /> Butuh bantuan?</button>
    </div>
    <LandingHelpDialog ref="help" />
    <AppModal ref="tips" title="Cara menemani teman yang sedang sedih">
      <p>Coba tanyakan, “Mau ditemani atau ingin sendiri dulu?” Dengarkan tanpa mendesak temanmu untuk bercerita.</p>
      <p>Jaga ceritanya. Kalau ia merasa tidak aman, tawarkan untuk menemaninya menemui guru BK atau orang dewasa yang dipercaya.</p>
    </AppModal>
  </div>
</template>

<style scoped src="../assets/student.css"></style>
