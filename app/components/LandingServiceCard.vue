<script setup lang="ts">
defineProps<{
  title: string;
  detail: string;
  heading: string;
  message: string;
  to: string;
  tone: "mint" | "lavender" | "sky";
  pose: 1 | 2 | 3;
}>();

const modal = useTemplateRef("modal");
const service = useService();
function openStory(path: string) {
  modal.value?.close();
  return navigateTo(path);
}
const storyOptions = [
  {
    title: "Tanpa nama",
    route: "/lapor/tanpa-nama",
    subtitle: "Bercerita tanpa menyebutkan namamu",
    icon: "ShieldCheck",
    tone: "mint",
  },
  {
    title: "Dengan akun",
    route: "/lapor/rahasia",
    subtitle: "Bercerita dan pantau tindak lanjutmu",
    icon: "UserRound",
    tone: "lavender",
  },
  {
    title: "Lacak ceritamu",
    route: "/cek-laporan",
    subtitle: "Lihat tindak lanjut cerita sebelumnya",
    icon: "Search",
    tone: "sky",
  },
] as const;
const counselOptions = [
  { id: 'request', title: 'Ajukan konsultasi', route: '/konsultasi', subtitle: 'Usulkan waktu untuk berbicara dengan guru BK', icon: 'Heart', tone: 'lavender' },
  { id: 'history', title: 'Konsultasi saya', route: '/konsultasi-saya', subtitle: 'Lihat permintaan dan statusnya', icon: 'UserRound', tone: 'mint' },
  { id: 'info', title: 'Kenali layanan BK', route: '/kenali-layanan-bk', subtitle: 'Pelajari cara meminta bantuan di sekolah', icon: 'Heart', tone: 'sky' },
] as const;
const learningOptions = [
  { id: 'materials', title: 'Materi edukasi', route: '/belajar', subtitle: 'Kenali perundungan dan cara menghadapinya', icon: 'BookOpen', tone: 'sky' },
  { id: 'media', title: 'Video dan infografis', route: null, subtitle: 'Media edukasi belum tersedia', icon: 'CirclePlay', tone: 'lavender' },
  { id: 'guidance', title: 'Tips dan panduan', route: '/belajar#kategori', subtitle: 'Pilih materi yang membantu dirimu dan teman', icon: 'ShieldCheck', tone: 'mint' },
  { id: 'faq', title: 'Tanya jawab', route: '/belajar/faq', subtitle: 'Temukan jawaban atas pertanyaan umum', icon: 'MessagesSquare', tone: 'orange' },
] as const;
</script>

<template>
  <AppCard :tone="tone" @click="modal?.open()">
    <b>{{ title }}</b>
    <span>{{ detail }}</span>
    <i><AppIcon name="ChevronRight" /></i>
    <NaruMascot :pose="pose" />
  </AppCard>

  <AppModal
    ref="modal"
    :title="heading"
    :inset-scroll="to === '/bercerita' || to === '/konsultasi' || to === '/belajar'"
    :class="to === '/bercerita' || to === '/konsultasi' || to === '/belajar' ? 'story-modal' : undefined"
  >
    <template #image>
      <NaruMascot :pose="pose" />
    </template>

    <p>{{ message }}</p>

    <template v-if="to === '/bercerita'">
      <h3 class="story-question">Bagaimana kamu ingin bercerita?</h3>

      <div class="story-shortcuts">
        <div
          v-for="option in storyOptions"
          :key="option.title"
          :class="option.tone"
          role="button"
          tabindex="0"
          @click="openStory(option.route)"
          @keydown.enter.prevent="openStory(option.route)"
          @keydown.space.prevent="openStory(option.route)"
        >
          <span class="shortcut-icon">
            <AppIcon :name="option.icon" :size="24" />
          </span>

          <div class="shortcut-content">
            <strong>{{ option.title }}</strong>
            <small>{{ option.subtitle }}</small>
          </div>
        </div>
      </div>

      <p class="story-status" role="status">
        {{ service.reporting ? 'Jika kamu butuh bantuan sekarang, temui guru BK atau orang dewasa yang kamu percaya.' : 'Pengiriman laporan baru belum aktif. Lacak ceritamu tetap dapat digunakan. Jika kamu butuh bantuan sekarang, temui guru BK atau orang dewasa yang kamu percaya.' }}
      </p>
    </template>

    <template v-else-if="to === '/konsultasi'">
      <h3 class="story-question">Apa yang ingin kamu lakukan?</h3>
      <div class="story-shortcuts">
        <div v-for="option in counselOptions" :key="option.id" :class="option.tone" role="button" tabindex="0"
          @click="openStory(option.route)" @keydown.enter.prevent="openStory(option.route)" @keydown.space.prevent="openStory(option.route)">
          <span class="shortcut-icon"><AppIcon :name="option.icon" :size="24" /></span>
          <div class="shortcut-content"><strong>{{ option.title }}</strong><small>{{ option.subtitle }}</small></div>
          <AppIcon name="ChevronRight" :size="18" />
        </div>
      </div>
      <p class="story-status">Permintaan konsultasi memakai akun siswa dan belum menjadi jadwal pasti. Jika kamu membutuhkan bantuan segera, temui orang dewasa yang kamu percaya.</p>
    </template>

    <template v-else-if="to === '/belajar'">
      <h3 class="story-question">Apa yang ingin kamu pelajari?</h3>
      <div class="story-shortcuts">
        <div v-for="option in learningOptions" :key="option.id" :class="option.tone"
          :role="option.route ? 'button' : undefined" :tabindex="option.route ? 0 : undefined" :aria-disabled="!option.route"
          @click="option.route && openStory(option.route)"
          @keydown.enter.prevent="option.route && openStory(option.route)"
          @keydown.space.prevent="option.route && openStory(option.route)">
          <span class="shortcut-icon"><AppIcon :name="option.icon" :size="24" /></span>
          <div class="shortcut-content"><strong>{{ option.title }}</strong><small>{{ option.subtitle }}</small></div>
          <AppIcon v-if="option.route" name="ChevronRight" :size="18" />
        </div>
      </div>
      <p class="story-status">Materi dan FAQ berasal dari konten sekolah yang aktif. Video dan infografis belum dapat ditampilkan.</p>
    </template>

    <NuxtLink v-else :to="to" class="block underline mb-5">
      {{ title }}
    </NuxtLink>
  </AppModal>
</template>

<style scoped>
:global(dialog.story-modal) {
  width: min(560px, calc(100vw - 32px));
  max-height: min(90dvh, 780px);
  overflow: hidden;
  padding: 0;
  border: 1px solid #dcece7;
  border-radius: 28px;
  box-shadow: 0 24px 80px #003d3b40;
}

:global(dialog.story-modal .modal-scroll) {
  margin-right: 6px;
  padding: clamp(20px, 4vw, 32px);
}

:global(dialog.story-modal .modal-scroll > img) {
  display: block;
  width: 88px;
  height: 88px;
  object-fit: contain;
  margin: 0 auto 10px;
}

:global(dialog.story-modal .modal-scroll > h2) {
  margin: 0 0 10px;
  font-size: clamp(25px, 5vw, 32px);
  text-align: center;
  color: var(--color-heading);
}

:global(dialog.story-modal .modal-scroll > p:first-of-type) {
  max-width: 44ch;
  margin: 0 auto 20px;
  font-size: 15px;
  line-height: 1.55;
  text-align: center;
}

:global(dialog.story-modal .nf-modal-actions) {
  display: flex;
  justify-content: stretch;
  margin-top: 18px;
}

:global(dialog.story-modal .nf-modal-actions .btn) {
  width: 100%;
}

.story-question {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 850;
  color: #083f42;
}

.story-shortcuts {
  display: grid;
  gap: 10px;
}

.story-shortcuts > div {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 76px;
  padding: 12px 14px;
  border: 1px solid #dcece7;
  border-radius: 18px;
  text-align: left;
  font-family: inherit;
}

.story-shortcuts .mint {
  background-color: #d3f3e8;
  color: #007d76;
}

.story-shortcuts .lavender {
  background-color: #ede2fa;
  color: #8055ad;
}

.story-shortcuts .sky {
  background-color: #dfeefc;
  color: #367bb1;
}

.story-shortcuts .orange {
  background-color: #fff0d8;
  color: #8b5515;
}

.story-shortcuts [aria-disabled="true"] {
  opacity: .7;
  cursor: not-allowed;
}

.shortcut-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 16px;
  background: #ffffff;
}

.shortcut-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
}

.shortcut-content strong {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.3;
  color: #083f42;
}

.shortcut-content small {
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  color: #395d59;
}

.story-status {
  max-width: none;
  margin: 16px 0 0;
  padding: 12px 14px;
  border-radius: 14px;
  background: #fff7e9;
  color: #67460f;
  font-size: 13px;
  line-height: 1.45;
}

@media (max-width: 480px) {
  .story-shortcuts > div {
    gap: 10px;
    padding: 12px;
    min-height: 70px;
    border-radius: 18px;
  }

  .shortcut-icon {
    width: 42px;
    height: 42px;
    border-radius: 14px;
  }

  .shortcut-content strong {
    font-size: 15px;
  }
}
</style>
