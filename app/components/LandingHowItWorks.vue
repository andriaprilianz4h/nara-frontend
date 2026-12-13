<script setup lang="ts">
import { useService } from '~/stores/service'
const service = useService()
</script>

<template>
  <section id="cara">
    <h2>Cara melapor</h2>
    <span v-if="!service.reporting">Setelah pelaporan online aktif, kamu bisa mengikuti langkah berikut.</span>
    <ol>
      <li>Pilih lapor tanpa nama atau masuk untuk laporan dengan identitas terbatas.</li>
      <li>Ceritakan kejadian yang kamu ingat. Bukti boleh dikosongkan.</li>
      <li>Untuk laporan tanpa nama, simpan nomor dan kunci akses agar kamu bisa membaca balasan petugas.</li>
    </ol>
  </section>
</template>