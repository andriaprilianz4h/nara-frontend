# NARA · Narasi Anak, Ruang Aman

Portal publik Modern Playful V2 memakai Nuxt 4, Vue 3, TypeScript strict, Pinia, Nuxt UI, Tailwind v4, Lucide dan Nunito Variable lokal. Referensi ada di assets/design-reference/landing-v2 pada akar workspace.

## Menjalankan

Gunakan Node.js 24.21.0 dan pnpm 10.28.2 dari nara-frontend.

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm dev --host 127.0.0.1
```

Buka http://127.0.0.1:3000 atau alamat lokal yang ditampilkan Nuxt. Gunakan satu proses dev per modul. Bila pnpm tersedia di PATH, awalan corepack dapat dihilangkan.

## Integrasi

NUXT_PUBLIC_API_BASE memakai /api/v1. Proxy pengembangan Nitro menuju http://127.0.0.1:8000/api/v1. Pada produksi, sediakan reverse proxy same-origin untuk prefiks ini. Tanpa backend, informasi bantuan dan navigasi tetap tersedia.

GET /health dan /school/profile tidak mengirim cookie. Nama sekolah berasal dari data.name. Profil mengikuti FE-NARA-002 sampai spesifikasi OpenAPI mencantumkannya. GET /me hanya dipanggil pada /login dengan cookie sesi same-origin. Respons 401 berarti belum ada sesi. Timeout empat detik. Pinia menyimpan status dan nama sekolah dalam memori.

NUXT_PUBLIC_REPORTING_ACTIVE=false merupakan bawaan. Nilai true hanya menampilkan pilihan privasi dan tautan ke /lapor dan /cek-laporan. Backend tetap memutuskan izin dan ketersediaan. Pengiriman, pelacakan, autentikasi penuh, aktivasi, cerita dan konsultasi daring belum tersedia. Gunakan data sintetis dan tunggu persetujuan SOP serta UAT sekolah sebelum pelaporan nyata.

## Struktur

- app/assets/main.css memuat token Tailwind, tipografi dan aturan responsif. Nuxt memuat Nunito lokal dari Fontsource.
- app/components memuat komponen App*, NaruMascot, navigasi, kerangka halaman dan bagian Landing*. Logo dan enam pose Naru ada di public.
- app/pages memuat /, /lapor, /tanpa-nama, /cek-laporan, /login, /aktivasi, /bercerita, /konsultasi dan /belajar.
- app/layouts memuat public, auth serta kerangka student dan admin. Pembatasan peran belum diterapkan.
- app/composables/useApi.ts dan app/stores/service.ts menangani koneksi dan respons API.
- screenshots memuat hasil Edge untuk lebar 390 dan 1440 px.

## Verifikasi

```powershell
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
```

Tes menggunakan hasil build terakhir, port loopback 43789 dan 43790 serta Microsoft Edge. Untuk Chrome atur $env:BROWSER_CHANNEL = 'chrome'. Playwright menguji beranda pada 360, 390, 414, 768, 1024, 1280, 1440 dan 1920 px serta halaman lain pada 360, 768 dan 1440 px. API sintetis mencakup profil sekolah, sesi, 401, data tidak valid dan koneksi gagal. Tes memeriksa navigasi keyboard, dialog, FAQ, pemisahan cookie dan konsol selain galat jaringan API yang sengaja dipicu. Tampilan aktif diperiksa lewat HTML SSR. Uji proxy dengan backend lokal secara terpisah.
## Formulir FE-NARA-003

Lihat [pustaka komponen](docs/components.md) dan [validasi Zod serta Laravel](docs/form-validation.md).
Jalankan server lokal lalu buka http://127.0.0.1:3000/dev/components. Jalankan `corepack pnpm test:showcase` pada terminal kedua. Rute ini hanya didaftarkan saat development. Gunakan data sintetis saja.

## Dashboard dan sesi

`/login` menggunakan Laravel Sanctum dengan cookie HttpOnly, cookie XSRF dan header X-XSRF-TOKEN. Sebelum aksi perubahan, frontend mengambil `/sanctum/csrf-cookie`. Profil dibaca ulang lewat `GET /api/v1/me`. Setelah masuk, akun menuju `/dashboard` atau kembali ke `/akun` untuk pengaturan sesi dan kata sandi.

Dashboard membaca `GET /api/v1/me/permissions` dan `GET /api/v1/me/navigation` sesuai `nara-backend/docs/openapi-rbac.yaml`. Nama tujuan `dashboard` dan `account` dipetakan ke rute Nuxt yang tersedia. Item tanpa tujuan dan grup kosong disembunyikan. Backend tetap memutuskan izin setiap operasi. Menu hanya disimpan dalam memori layout dan dimuat ulang ketika rute akun berubah atau jendela kembali aktif.

Proxy Nuxt development meneruskan `/sanctum` dan `/api/v1` ke backend tanpa mengganti host asal. Pastikan konfigurasi Laravel mengizinkan origin frontend. Tetapkan NUXT_PUBLIC_API_BASE=/api/v1 pada .env lokal bila diperlukan. MFA belum memiliki UI verifikasi. Backend menolak login akun yang MFA-nya tertunda.

Setelah build, jalankan `corepack pnpm test:auth` untuk menguji login secara sintetis. Tes menjalankan hasil build pada loopback port 43791 dan membuka Microsoft Edge. Hasil terakhir dicatat di PROGRESS.md.
