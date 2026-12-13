# Komponen NARA V2

Semua komponen di app/components tersedia melalui auto-import Nuxt. Buka /dev/components saat development. Pilih kondisi dan kerapatan untuk membandingkan tampilan. Gunakan data sintetis saja.

## Kontrol formulir

Props umum ada di app/lib/fields.ts. label wajib. name, id, placeholder, description, hint, required, disabled, readonly, loading, error, success, autocomplete, leadingIcon, trailingIcon dan size bersifat opsional. Ikon menerima komponen Vue seperti Mail dari @lucide/vue. class diterapkan ke pembungkus. Pilih size comfortable atau compact. Field tanpa id mendapat ID stabil dari Vue. Gunakan name yang sama dengan jalur validasi.

Kontrol memancarkan update:modelValue, focus dan blur (FocusEvent), serta change (Event). Gunakan v-model untuk nilai terbaru, termasuk saat menghapus file. Tidak ada slot wajib. Properti yang tidak berlaku bagi elemen asli, seperti placeholder pada checkbox, tidak memberi efek.

| Komponen | Model | Kegunaan dan props tambahan |
| --- | --- | --- |
| AppInput | string | Teks, type text/email/tel/url/search, inputmode numeric/text/email |
| AppPasswordInput | string | Tombol visibilitas, indikator Caps Lock, checklist boolean dan match berisi nilai pembanding. Autocomplete bawaan current-password |
| AppTextarea | string | Catatan, rows bawaan 4 |
| AppSelect | string | Pilihan tunggal, options |
| AppSearchSelect | string | Pencarian lokal dengan options, panah, Enter dan Escape |
| AppCheckbox | boolean | Persetujuan |
| AppRadioGroup | string | Pilihan tunggal dengan options dan navigasi panah bawaan browser |
| AppSwitch | boolean | Pengaturan dua keadaan |
| AppDatePicker | string | Tanggal lokal YYYY-MM-DD |
| AppTimePicker | string | Jam lokal HH:mm |
| AppFileUpload | File[] | Pemilih file dan seret-lepas. multiple, types, maxBytes, preview, progress, fileErrors dan evidence |

options adalah array objek dengan label dan value berupa string serta disabled opsional. Pada kontrol tanpa readonly asli, pilihan dikunci. Kirim nilai model saat menyusun payload. AppSearchSelect menggunakan label untuk pencarian dan value untuk model.

AppFormField menerima props umum dan group untuk grup berlabel. Slot default menerima control untuk v-bind ke elemen asli. AppFormSection menerima title, description dan size. Slot default berisi kontrol. Gunakan legend dan label yang deskriptif. Pesan error terhubung lewat aria-describedby dan aria-invalid serta diawali instruksi teks. Loading menonaktifkan kontrol. Jangan mengandalkan warna saja.

```vue
<script setup lang="ts">
const nis = ref('')
const attachments = ref<File[]>([])
const upload = useTemplateRef('upload')
</script>

<template>
  <AppFormSection title="Data contoh">
    <AppInput v-model="nis" name="nis" label="NIS" inputmode="numeric" required />
    <AppFileUpload ref="upload" v-model="attachments" label="Lampiran" evidence
      :types="['image/png', 'image/jpeg']" :max-bytes="1048576" multiple />
  </AppFormSection>
</template>
```

File tetap di memori, termasuk entri tidak valid agar pengguna bisa menghapusnya. Cek upload.value?.errors.some(Boolean) sebelum mengirim. fileErrors dan progress (0–100) berasal dari parent, sesuai urutan file terkini. types menerima MIME, tipe umum seperti image/* atau ekstensi seperti .png. Batas ukuran per file dalam byte. Preview bawaan mati, hanya PNG, JPEG dan WebP yang lolos pemeriksaan lokal dapat memakai object URL. URL dilepas saat daftar berubah atau komponen dilepas. Jangan meminta materi intim. Bukti bersifat opsional. Validasi isi dan izin tetap di backend.

## Umpan balik dan navigasi

| Komponen | Props, slot dan event |
| --- | --- |
| AppModal | title, slot image/default/actions, metode open dan close, event close. Dialog HTML menjaga fokus dan mendukung Escape |
| AppConfirmDialog | title, confirmLabel, metode ask(message) menghasilkan Promise boolean. Event confirm atau cancel |
| AppToast | Pasang satu kali pada halaman. useAppToast().show(pesan, 'success' atau 'error') dan dismiss(). Hilang setelah enam detik. Gunakan pesan umum tanpa data pribadi |
| AppLoading | label opsional untuk pembaca layar |
| AppSkeleton | rows, bawaan 3, dekoratif |
| AppEmptyState | title, description dan slot default untuk aksi |
| AppErrorState | title, description, event retry. Slot default mengganti tombol |
| AppStepper | steps berupa string[], disabled, model indeks mulai 0, event change(index). Tombol aktif ditandai aria-current. Parent menentukan izin pindah tahap |

```vue
<script setup lang="ts">
const { dialog, confirm } = useConfirmDialog()
const { show } = useAppToast()
async function check() {
  if (await confirm('Lanjutkan latihan?')) show('Pilihan dikonfirmasi.')
}
</script>

<template>
  <AppButton @click="check">Konfirmasi</AppButton>
  <AppConfirmDialog ref="dialog" />
  <AppToast />
</template>
```

## Token dan pengujian

app/assets/main.css menyediakan Nunito, primary, primary-dark, heading, body dan paper. app/assets/forms.css mengatur --field-height (48px), --field-compact (40px), --field-radius (14px), --field-line, --field-error dan --field-muted. Fokus memakai primary. Animasi mengikuti prefers-reduced-motion.

Jalankan pnpm test:showcase saat Nuxt lokal berjalan di 127.0.0.1:3000. Tes Edge menulis screenshot desktop dan ponsel di screenshots. Setelah pnpm build, pnpm test memeriksa regresi portal serta 404 pada URL showcase produksi.