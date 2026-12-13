<script setup lang="ts">
import { useService } from '~/stores/service'
const service = useService()
const auth = useAuth()
const canOpenDashboard = computed(() => Boolean(auth.user) && auth.permissions.includes('dashboard.view'))
const openHelp = inject<() => void>('openLandingHelp')
</script>

<template>
  <section class="sky">
    <svg class="wave" aria-hidden="true" viewBox="0 0 1440 80" preserveAspectRatio="none">
      <path fill="var(--color-paper)" d="M0 20Q250 90 600 45T1100 40T1440 10V80H0Z" />
    </svg>
    <AppContainer class="hero">
      <div>
        <AppBadge aria-live="polite">
          <AppIcon name="School" :size="18" />
          {{ service.school || (service.status === 'loading' ? 'Memuat sekolah…' : 'Profil sekolah belum tersedia') }}
        </AppBadge>
        <h1>Berani Bercerita,<br><span>Bersama Kita Jaga</span><b>.</b></h1>
        <p>Kamu tidak sendiri. Kalau ada yang membuatmu tidak nyaman, kamu boleh bercerita tentang dirimu atau temanmu.</p>
        <template v-if="service.reporting">
          <strong class="notice">Kamu bisa memilih Tanpa Nama atau Identitas Rahasia.</strong>
          <div class="actions">
            <AppButton to="/lapor">Mulai Melapor</AppButton>
            <AppButton secondary to="/cek-laporan">Cek Laporan</AppButton>
            <AppButton v-if="canOpenDashboard" secondary to="/dashboard">Buka dashboard</AppButton>
          </div>
        </template>
        <template v-else>
          <strong class="notice">Pelaporan online belum aktif. Kamu tetap bisa minta bantuan.</strong>
          <div class="actions">
            <AppButton @click="openHelp?.()"><AppIcon name="Heart" /> Cari bantuan sekarang</AppButton>
            <AppButton v-if="canOpenDashboard" secondary to="/dashboard">Buka dashboard</AppButton>
            <AppButton v-else secondary to="/#cara">Cara melapor</AppButton>
          </div>
        </template>
      </div>
      <div class="art">
        <svg aria-hidden="true" viewBox="0 0 500 440">
        <ellipse cx="250" cy="244" rx="219" ry="174" fill="#fff8d9" transform="rotate(-14 250 244)"/>
        <path d="M14 276Q-20 395 213 393T485 210Q490 100 420 110" fill="none" stroke="#068d82" stroke-width="3" stroke-dasharray="7 9"/>
        <path fill="#ffad3d" d="M404 28l9 24 25 9-25 9-9 25-9-25-25-9 25-9zM25 155l7 17 17 7-17 7-7 17-7-17-17-7 17-7z"/>
        <path fill="#b991e3" d="M445 313c-36-47 24-51 16-20 23-23 49 16-16 20"/>
        </svg>
        <NaruMascot :pose="0" alt="Naru melambaikan sayap" />
        <div class="bubble">Hai, aku Naru!</div>
      </div>
    </AppContainer>
  </section>
</template>
