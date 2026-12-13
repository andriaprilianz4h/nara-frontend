<script setup lang="ts">
const questions = [
  {
    question: 'Bolehkah aku melapor untuk teman?',
    answer: 'Boleh. Ceritakan apa yang kamu lihat atau dengar. Kamu tidak perlu menyelidiki sendiri.'
  },
  {
    question: 'Kalau tanpa nama, apa yang perlu kujaga?',
    answer: 'Nama, foto, dan detail kejadian bisa membuatmu dikenali. Bagikan hanya yang diperlukan dan simpan kunci akses untuk dirimu sendiri.'
  },
  {
    question: 'Bagaimana kalau aku belum punya bukti?',
    answer: 'Kamu tetap boleh bercerita. Jangan mengambil risiko untuk mengumpulkan bukti.'
  },
  {
    question: 'Bagaimana jika yang terlibat adalah guru?',
    answer: 'Pilih orang dewasa lain yang kamu percaya dan tidak terlibat. Kamu bisa meminta pendampingan saat menyampaikan kejadian.'
  }
]
</script>

<template>
  <section id="faq">
    <h2>Sering ditanyakan</h2>
    <AppAccordion :items="questions" />
  </section>
</template>