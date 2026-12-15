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
function openAnonymousStory() {
  modal.value?.close();
  return navigateTo("/lapor/tanpa-nama");
}
const storyOptions = [
  {
    title: "Tanpa nama",
    subtitle: "Bercerita tanpa menyebutkan namamu",
    icon: "ShieldCheck",
    tone: "mint",
  },
  {
    title: "Dengan akun",
    subtitle: "Bercerita dan pantau tindak lanjutmu",
    icon: "UserRound",
    tone: "lavender",
  },
  {
    title: "Lacak ceritamu",
    subtitle: "Lihat tindak lanjut cerita sebelumnya",
    icon: "Search",
    tone: "sky",
  },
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
    :inset-scroll="to === '/bercerita'"
    :class="to === '/bercerita' ? 'story-modal' : undefined"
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
          type="button"
          :disabled="option.title !== 'Tanpa nama'"
          @click="option.title === 'Tanpa nama' && openAnonymousStory()"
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
        Layanan bercerita online belum aktif. Jika kamu butuh bantuan sekarang,
        temui guru BK atau orang dewasa yang kamu percaya.
      </p>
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
