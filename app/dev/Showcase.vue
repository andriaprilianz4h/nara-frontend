<script setup lang="ts">
import { UserRound, Mail, Check } from '@lucide/vue'
import { z } from 'zod'
import { nis, username } from '~/lib/validation'

useHead({ title: 'Komponen NARA', meta: [{ name: 'robots', content: 'noindex' }] })
const colors = ['primary', 'primary-dark', 'heading', 'body', 'paper', 'mint', 'lavender', 'sky', 'accent']
const options = ['7A', '7B', '8A'].map(value => ({ label: 'Kelas ' + value, value }))
const modes = ['Default', 'Terisi', 'Nonaktif', 'Baca saja', 'Memuat', 'Error', 'Sukses']
const mode = ref('Default')
const compact = ref(false)
const previewPortal = ref(false)
const common = computed(() => ({
  disabled: mode.value === 'Nonaktif', readonly: mode.value === 'Baca saja',
  loading: mode.value === 'Memuat', error: mode.value === 'Error' ? 'Periksa pilihanmu.' : undefined,
  success: mode.value === 'Sukses' ? 'Isian sesuai.' : undefined
}))
const filled = computed(() => !['Default', 'Error'].includes(mode.value))
function sample() {
  return {
    name: filled.value ? 'Ari Demo' : '', password: '', confirmation: '',
    story: filled.value ? 'Contoh catatan untuk latihan.' : '',
    group: filled.value ? '7A' : '', search: filled.value ? '7B' : '', radio: filled.value ? '8A' : '',
    check: filled.value, toggle: filled.value, day: filled.value ? '2026-12-12' : '',
    hour: filled.value ? '08:30' : ''
  }
}
const values = ref(sample())
const files = ref<File[]>([])
const preview = ref(false)
watch(mode, () => {
  values.value = sample()
  files.value = filled.value ? [new File(['Demo'], 'contoh.txt', { type: 'text/plain' })] : []
})
const { show } = useAppToast()
const { dialog, confirm } = useConfirmDialog()
const result = ref('')
async function ask() {
  result.value = await confirm('Ingin melanjutkan latihan ini?') ? 'Dikonfirmasi' : 'Dibatalkan'
}
const step = ref(0)
const schema = z.object({ username, nis })
const state = reactive({ username: '', nis: '' })
const { errors, clear, apply, message } = useApiValidation()
function invalid(event: { errors: { name?: string, message: string }[] }) {
  clear()
  for (const issue of event.errors) if (issue.name) errors.value[issue.name] ??= issue.message
  document.getElementById('demo-' + event.errors[0]?.name)?.focus()
}
function serverDemo() {
  apply({ status: 422, data: { errors: { username: ['Username wajib diisi.'], 'siswa.0.nis': ['Masukkan NIS kamu.'] } } })
}
</script>

<template>
  <AppContainer class="showcase" :class="{ dense: compact }">
    <div class="demo-top">
      <AppLogo />
      <AppBadge>Mode pengembangan</AppBadge>
    </div>
    <div class="demo-banner">
      <div>
        <span>PUSTAKA DESAIN · NARA V2</span>
        <h1>Komponen NARA</h1>
        <p>Coba formulir dengan data contoh. Jangan masukkan data pribadi atau kata sandi asli.</p>
      </div>
      <NaruMascot :pose="3" alt="Naru membaca" />
    </div>
    <AppFormSection title="Tipografi dan warna">
      <div>
        <strong class="text-2xl">Nunito Variable</strong>
        <p>Berani Bercerita, Bersama Kita Jaga.</p>
      </div>
      <div class="palette">
        <span v-for="color in colors" :key="color" :style="{ background: 'var(--color-' + color + ')' }" :title="color" />
      </div>
    </AppFormSection>
    <AppFormSection title="Tombol">
      <AppButton @click="show('Contoh notifikasi.')"><AppIcon name="Heart" /> Utama</AppButton>
      <AppButton secondary @click="show('Contoh kendala.', 'error')">Sekunder</AppButton>
      <AppButton disabled>Nonaktif</AppButton>
    </AppFormSection>
    <AppFormSection title="Tampilan kontrol" description="Ganti kondisi untuk memeriksa semua isian di bawah.">
      <AppSelect v-model="mode" label="Kondisi" :options="modes.map(value => ({ label: value, value }))" />
      <AppSwitch v-model="compact" label="Kerapatan ringkas" />
    </AppFormSection>
    <AppFormSection title="Isian formulir">
      <AppInput v-model="values.name" v-bind="common" name="nama" label="Nama lengkap" required
        placeholder="Masukkan nama" :leading-icon="UserRound" :hint="values.name.length + ' karakter'" />
      <AppInput v-bind="common" type="email" label="Email" model-value="demo@example.test"
        :leading-icon="Mail" :trailing-icon="Check" readonly />
      <AppTextarea v-model="values.story" v-bind="common" label="Catatan" placeholder="Tulis catatan contoh" :rows="2" />
    </AppFormSection>
    <AppFormSection title="Kata sandi">
      <AppPasswordInput v-model="values.password" v-bind="common" label="Kata sandi baru" name="password"
        autocomplete="new-password" checklist />
      <AppPasswordInput v-model="values.confirmation" v-bind="common" label="Konfirmasi kata sandi"
        autocomplete="new-password" :match="values.password" />
    </AppFormSection>
    <AppFormSection title="Kontrol pilihan">
      <AppSelect v-model="values.group" v-bind="common" label="Kelas" :options="options" />
      <AppSearchSelect v-model="values.search" v-bind="common" label="Cari kelas" :options="options" placeholder="Ketik kelas" />
      <AppRadioGroup v-model="values.radio" v-bind="common" label="Kelompok" :options="options" />
      <AppCheckbox v-model="values.check" v-bind="common" label="Saya sudah membaca panduan" />
      <AppSwitch v-model="values.toggle" v-bind="common" label="Pengingat" />
    </AppFormSection>
    <AppFormSection title="Tanggal dan waktu">
      <AppDatePicker v-model="values.day" v-bind="common" label="Tanggal latihan" />
      <AppTimePicker v-model="values.hour" v-bind="common" label="Jam latihan" />
    </AppFormSection>
    <AppFormSection title="Unggah file">
      <AppFileUpload v-model="files" v-bind="common" label="Lampiran contoh" evidence multiple :preview="preview"
        :progress="mode === 'Memuat' ? [40] : undefined"
        :types="['image/png', 'text/plain']" :max-bytes="1024" hint="PNG atau TXT, maksimal 1 KB. File tidak dikirim." />
      <AppSwitch v-model="preview" label="Pratinjau PNG lokal" />
    </AppFormSection>
    <AppFormSection title="Umpan balik dan dialog">
      <AppAlert>Data latihan hanya untuk halaman ini.</AppAlert>
      <AppButton @click="ask">Buka konfirmasi</AppButton>
      <span role="status">{{ result }}</span>
    </AppFormSection>
    <AppConfirmDialog ref="dialog" />
    <AppToast />
    <AppFormSection title="Memuat, kosong dan gagal">
      <div class="grid gap-4 content-center"><AppLoading /><AppSkeleton /></div>
      <AppEmptyState description="Coba pilihan lain." />
      <AppErrorState @retry="show('Contoh percobaan ulang.')" />
    </AppFormSection>
    <AppFormSection title="Tahapan">
      <AppStepper v-model="step" :steps="['Identitas', 'Pilihan', 'Tinjau']" />
    </AppFormSection>
    <UForm novalidate :schema="schema" :state="state" :validate-on="[]" @error="invalid" @submit="clear(); show('Format isian sesuai.')">
      <AppFormSection title="Validasi formulir">
        <AppInput id="demo-username" v-model="state.username" name="username" label="Username" required :error="errors.username" />
        <AppInput id="demo-nis" v-model="state.nis" name="nis" label="NIS" inputmode="numeric" required :error="errors.nis || errors['siswa.0.nis']" />
        <button class="btn" type="submit">Periksa isian</button>
        <AppButton secondary @click="serverDemo">Contoh Laravel 422</AppButton>
        <AppAlert v-if="message">{{ message }}</AppAlert>
      </AppFormSection>
    </UForm>
    <AppFormSection title="Komponen beranda">
      <AppAccordion :items="[{ question: 'Di mana contoh lengkapnya?', answer: 'Lihat beranda untuk navigasi, kartu dan FAQ.' }]" />
      <AppCard tone="mint" @click="show('Contoh kartu.')"><b>Kartu layanan</b><NaruMascot :pose="1" /></AppCard>
      <ChoiceCard to="/" title="Buka beranda" detail="Lihat semua bagian V2"><AppIcon name="Heart" /></ChoiceCard>
      <AppButton secondary :aria-expanded="previewPortal" aria-controls="portal-example" @click="previewPortal = !previewPortal">
        {{ previewPortal ? 'Tutup pratinjau' : 'Pratinjau beranda V2' }}
      </AppButton>
    </AppFormSection>
    <div id="portal-example">
      <SiteShell v-if="previewPortal">
        <LandingHero />
        <AppContainer>
          <LandingServices />
          <div class="info">
            <LandingHowItWorks />
            <LandingFaq />
          </div>
        </AppContainer>
      </SiteShell>
    </div>
  </AppContainer>
</template>

<style scoped>
.showcase { display: grid; grid-template-columns: minmax(0,1fr); gap: 25px; padding: 24px 0 64px; }
.dense { --field-height: var(--field-compact); }
.demo-top, .demo-banner, .palette { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.demo-top { flex-wrap: wrap; }
.demo-banner { padding: clamp(20px, 4vw, 48px); border-radius: var(--radius-card); background: linear-gradient(125deg,var(--color-hero-start),var(--color-hero-end)); }
.demo-banner img { width: 22%; }
.demo-banner span { color: var(--color-primary-dark); font-size: 13px; letter-spacing: .08em; font-weight: 950; }
.demo-banner h1 { font-size: clamp(32px, 5vw, 60px); margin: 12px 0; }
.palette span { flex: 1; height: 48px; border-radius: 10px; border: 1px solid var(--field-line); }
.showcase :deep(.btn:disabled) { background: var(--field-muted); color: var(--color-body); box-shadow: none; cursor: not-allowed; }
@media(max-width: 600px) {
  .demo-banner img { display: none; }
  .demo-banner p { margin: 0; }
}
</style>
