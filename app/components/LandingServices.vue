
<script setup lang="ts">
const cards = [
  {
    title: 'Bercerita', detail: 'Mulai dari apa yang kamu rasakan.', tone: 'mint',
    pose: 1, to: '/bercerita', heading: 'Mulai dengan satu kalimat',
    message: 'Tidak apa-apa kalau kamu bingung harus mulai dari mana. Naru siap mendengarkanmu.'
  },
  {
    title: 'Konsultasi BK', detail: 'Cari waktu untuk bicara dengan guru BK.', tone: 'lavender',
    pose: 2, to: '/konsultasi', heading: 'Kamu tidak harus sendiri.',
    message: 'Kamu boleh meminta waktu untuk berbicara dengan guru BK. Pilih cara yang paling cocok untukmu.'
  },
  {
    title: 'Ruang Belajar', detail: 'Pelajari cara membantu teman.', tone: 'sky',
    pose: 3, to: '/belajar', heading: 'Belajar untuk saling menjaga.',
    message: 'Yuk, kenali perundungan, pahami perasaanmu, dan belajar menciptakan sekolah yang lebih aman bersama Naru.'
  }
] as const
</script>

<template>
  <section id="ruang">
    <h2>Ruang untukmu <AppIcon class="spark" name="Sparkle" :size="26" /></h2>
    <div class="tiles">
      <LandingServiceCard v-for="card in cards" :key="card.to" v-bind="card" />
    </div>
  </section>
</template>
