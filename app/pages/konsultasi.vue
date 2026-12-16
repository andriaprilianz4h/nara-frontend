<script setup lang="ts">
definePageMeta({ layout: 'dashboard', middleware: 'authenticated' })
useHead({ title: 'Ajukan konsultasi BK' })
const auth = useAuth()
const student = computed(() => auth.user?.roles.includes('STUDENT'))
const help = useTemplateRef('help')
</script>

<template>
  <section class="request-page">
    <div class="request-hero"><div><h1>Mari berbicara.</h1><p>Kamu boleh meminta waktu untuk berbicara dengan guru BK.</p></div><NaruMascot :pose="1" alt="" /></div>
    <AppAlert>Pengajuan ini menggunakan akunmu dan terpisah dari laporan resmi. Ini bukan layanan darurat. Jika kamu sedang dalam bahaya, cari orang dewasa yang kamu percaya. <button type="button" class="help-link" @click="help?.open()">Bantuan langsung</button></AppAlert>
    <AppAlert v-if="!student" role="alert">Formulir konsultasi hanya tersedia untuk akun siswa.</AppAlert>
    <div v-else class="request-card"><h2>Ajukan konsultasi</h2><p>Pilih topik dan usulkan waktu yang cocok untukmu. Kamu tidak perlu menuliskan detail masalah pribadi di sini.</p><ConsultationForm /></div>
    <LandingHelpDialog ref="help" />
  </section>
</template>

<style scoped>
.request-page { display:grid; gap:20px; max-width:980px }
.request-hero { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:24px; border-radius:24px; background:var(--color-lavender) }
.request-hero h1 { margin:0 0 8px; font-size:clamp(30px,5vw,42px) }
.request-hero p { font-size:16px }
.request-hero img { width:96px; height:96px; object-fit:contain }
.request-card { display:grid; gap:14px; padding:clamp(20px,4vw,30px); border:1px solid #ddd2e8; border-radius:24px; background:#fff }
.request-card h2 { margin:0 }
.request-card p { font-size:15px }
.help-link { text-decoration:underline; color:var(--color-primary-dark) }
@media(max-width:500px) { .request-hero img { width:70px; height:70px } }
</style>
