<script setup lang="ts">
const cards = [
  {
    title: 'Bercerita', detail: 'Mulai dari apa yang kamu rasakan.', tone: 'mint',
    pose: 1, to: '/bercerita', heading: 'Mulai dengan satu kalimat',
    message: 'Kamu bisa bilang, “Aku mau cerita sesuatu, tapi aku bingung mulai dari mana.” Pilih orang yang kamu percaya dan tempat yang nyaman. Cerita online belum aktif.'
  },
  {
    title: 'Konsultasi BK', detail: 'Cari waktu untuk bicara dengan guru BK.', tone: 'lavender',
    pose: 2, to: '/konsultasi', heading: 'Bicara dengan guru BK',
    message: 'Temui guru BK di sekolah dan tanyakan kapan kalian bisa bicara berdua. Kamu boleh mengajak orang yang kamu percaya. Jadwal online belum tersedia.'
  },
  {
    title: 'Ruang Belajar', detail: 'Pelajari cara membantu teman.', tone: 'sky',
    pose: 3, to: '/belajar', heading: 'Saat temanmu bercerita',
    message: 'Dengarkan tanpa menyalahkan. Tanyakan, “Kamu mau aku temani cari bantuan?” Hindari meneruskan cerita atau tangkapan layar ke grup kelas.'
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