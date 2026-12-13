# Validasi formulir

Gunakan skema Zod dari ~/lib/validation. Validasi browser membantu siswa memperbaiki isian. Server tetap menentukan izin, validitas dan keberhasilan tindakan.

| Ekspor | Aturan |
| --- | --- |
| required(label) | String wajib, trim spasi luar |
| username | Trim, lowercase, 1–128 karakter |
| nis | String angka, panjang fleksibel |
| nisn | String 10 angka |
| email | Format email Zod |
| date, time | Tanggal ISO dan jam menit lokal |
| loginPassword | 1–128 karakter tanpa trim |
| newPassword | 15–128 karakter tanpa trim |
| loginSchema | username dan password untuk validasi lokal |
| passwordPair | password dan password_confirmation harus sama |
| passwordChange | Tambahkan current_password dan tolak kata sandi baru yang sama |
| fileError(file, maxBytes?, types?) | String kosong bila lolos, pesan bila ukuran atau jenis tidak sesuai |

Aturan kata sandi mengikuti nara-backend/docs/authentication.md dan openapi-auth.yaml. Jangan mengubah spasi, memblokir paste, mencatat isi, atau menyimpan kata sandi ke storage, Pinia maupun analytics. Gunakan autocomplete current-password untuk kata sandi lama dan new-password untuk kedua isian baru. NIS dan NISN selalu memakai input teks. Batas NISN 10 digit serta NIS numerik adalah asumsi UI karena kontrak autentikasi hanya menentukan username string.

## Sesi dan CSRF Sanctum

Gunakan api.csrf() sebelum login, logout dan ganti kata sandi. Browser menerima cookie XSRF-TOKEN dan cookie sesi HttpOnly secara same-origin. API client membaca token CSRF terbaru untuk setiap POST atau PUT, decode satu kali, lalu mengirim X-XSRF-TOKEN. Proxy development meneruskan /sanctum dan /api/v1 ke backend dengan host asal dipertahankan. Jangan meneruskan cookie dari SSR ke backend. Login harus diikuti pemeriksaan /me dan profil login harus sesuai sesi. Jangan cache HTML halaman akun atau data profil pada CDN.

useAuth menyimpan profil hanya dalam memori Pinia. Panggil refresh() saat memulihkan sesi browser. Hapus profil saat logout, 401 atau 419. Respons 401 berarti pengunjung belum memiliki sesi. Respons 403 ditampilkan sebagai akses ditolak. Halaman /akun memakai middleware authenticated dan mengembalikan tujuan internal yang dibatasi allowlist setelah login.

MFA belum memiliki alur verifikasi frontend. Backend menolak akun dengan faktor kedua aktif, sehingga login tidak boleh diarahkan ke dashboard bila tidak menerima profil autentikasi valid.

## Validasi dan pemetaan

useFormErrors() menyediakan ref errors, message, clear(name?) dan setIssues(result.error.issues). useApiValidation() menambahkan apply(error) yang menerima kegagalan ofetch dengan status dan data atau response.status dan response._data. Periksa key dengan jalur bertitik. Array pesan Laravel menggunakan pesan pertama. Objek bersarang dan siswa[0].nis menjadi siswa.0.nis.

```vue
<script setup lang="ts">
import { z } from 'zod'
import { nis } from '~/lib/validation'

const schema = z.object({ nis })
const state = reactive({ nis: '' })
const { errors, message, clear, setIssues, apply } = useApiValidation()
function validate() {
  clear()
  const result = schema.safeParse(state)
  if (!result.success) setIssues(result.error.issues)
}
function example422() {
  apply({ status: 422, data: { errors: { nis: ['Masukkan NIS kamu.'] } } })
}
</script>

<template>
  <form novalidate @submit.prevent="validate">
    <AppInput v-model="state.nis" name="nis" label="NIS" required inputmode="numeric"
      :error="errors.nis" @update:model-value="clear('nis')" />
    <AppAlert v-if="message">{{ message }}</AppAlert>
    <button type="submit" class="btn">Periksa</button>
    <AppButton @click="example422">Contoh 422</AppButton>
  </form>
</template>
```

Untuk Nuxt UI, lihat app/dev/Showcase.vue. UForm menggunakan :state dan :schema, novalidate menonaktifkan dialog validasi bawaan agar pesan Zod tampil konsisten. Handler error memetakan name dan message serta memindahkan fokus ke isian pertama. Handler submit hanya memeriksa format contoh. Pada integrasi sungguhan gunakan apply(error) dalam catch dan jangan tampilkan error mentah.

## Kegagalan layanan

parseApiError di app/lib/apiErrors.ts memilih pesan ramah untuk 400, 401, 403, 404, 409, 419, 422, 429, 500, timeout dan jaringan. Hanya pesan validasi per kolom 422 yang ditampilkan sebagai teks, tanpa HTML. Backend harus mengirim pesan yang aman bagi pengguna. Jangan menyertakan payload, query, trace, kata sandi atau identitas di pesan.

Pada /me tanpa sesi, 401 adalah kondisi biasa. Saat integrasi autentikasi nanti, segarkan CSRF setelah 419 dan minta pengguna mengulang tindakan. Hormati Retry-After untuk 429. Jangan mengulang pengiriman data sensitif secara otomatis. FE-NARA-003 tidak menambahkan endpoint tulis.
