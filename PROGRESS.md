# Progres Frontend NARA

- Selesai dan diverifikasi sebelumnya: FE-NARA-001 sampai FE-NARA-003.
- Selesai: FE-NARA-004 UI login, sesi Sanctum/CSRF, refresh profil, arahkan berdasarkan role, keluar, ganti kata sandi, validasi dan pemetaan error.
- Verifikasi ulang pada FE-NARA-005. Tombol masuk dan ganti kata sandi kini mengirim formulir. `pnpm test:auth` lulus pada hasil build lokal dengan API sintetis, termasuk CSRF, refresh sesi, ganti kata sandi, logout, 403, 419, 422 dan 429.

## FE-NARA-025 — Student Story (UI awal, tanpa data backend)

Selesai dikerjakan UI-nya pada sesi ini. Halaman `/cerita` dibuat untuk siswa dengan form topik dan isi cerita, riwayat pribadi, dan pesan bahwa cerita terpisah dari laporan resmi. API client `useApi` diperluas dengan `topics()`, `stories()`, dan `createStory()`. Halaman lama `/bercerita` diarahkan ke `/cerita`.

- `app/pages/cerita.vue` — halaman baru, layout dashboard, validasi Zod, loading/error/empty state, riwayat cerita.
- `app/composables/useApi.ts` — ditambahi metode story sesuai kontrak BE-NARA-028 (`/counseling/topics`, `/me/stories`, `POST /stories`).
- `app/pages/bercerita.vue` — redirect ke `/cerita`.
- Typecheck, build, dan `pnpm test` (12/12) lulus.

Catatan: Backend BE-NARA-028 masih backlog, sehingga endpoint story belum tersedia. UI masih menggunakan data kosong / simulasi sesuai instruksi task "UI nya tanpa data dulu".

## FE-NARA-005

- Implementasi selesai. Dashboard dan halaman akun memakai sidebar berbasis `/me/navigation` dan `/me/permissions`, dengan drawer pada layar kecil. Sesi dipulihkan melalui `/me`. Menu lama dibersihkan sebelum akses dimuat ulang.
- Rute yang tersedia untuk menu backend saat ini adalah `dashboard` dan `account`. Grup tanpa tujuan yang tersedia disembunyikan. Kontrak aktual ada di `nara-backend/docs/openapi-rbac.yaml`. OpenAPI bersama belum memuat kedua endpoint baru.
- Proxy Laravel lokal mengembalikan HTTP 204 pada CSRF dan 401 pada ketiga endpoint privat tanpa sesi. Pengujian sesi terautentikasi terhadap Laravel aktual belum dilakukan. Playwright memakai data sintetis.
- Typecheck, build, `pnpm test` (10/10), dan `pnpm test:showcase` lulus. Uji dashboard mencakup tujuh profil sintetis, 360, 390, 768 dan 1440 px, navigasi keyboard, refresh `/akun`, 403, logout, dan pergantian akun.
- Task berikutnya adalah FE-NARA-006 mengikuti prioritas proyek.

## Penyesuaian layout login

- Layout login menggunakan panel merek dan formulir yang disusun pengguna, dengan satu maskot, satu tautan kembali, serta nama sekolah dari API. Bantuan langsung menggunakan dialog yang sudah tersedia.
- Typecheck, build, tes portal (10/10), tes autentikasi sintetis, dan showcase lulus. Uji Edge pada 360, 390, 768 dan 1440 px lulus untuk layout, keyboard, validasi, serta dialog bantuan. Login dengan akun Laravel aktual belum diuji.

## Beranda dengan sesi autentikasi

- Selesai. Header dan CTA beranda mengikuti sesi serta izin dari API. Bantuan langsung tetap tersedia, dan menu akun menggunakan inisial serta logout Sanctum.
- Lulus. Typecheck, build, tes portal (10/10), tes autentikasi dengan API sintetis, dan showcase. Tes mencakup enam viewport, keyboard, pemulihan sesi setelah refresh atau di tab baru, sesi kedaluwarsa, dan logout.
- Kendala verifikasi. Login dan logout dengan sesi Laravel aktual belum diuji. Screenshot desktop dan mobile memakai akun sintetis.
- Berikutnya. Lanjutkan FE-NARA-006 sesuai prioritas proyek.

## Dynamic Sidebar Navigation

- Sidebar desktop dan drawer mobile memakai pohon `/me/navigation`. Menu diurutkan di setiap tingkat dan disimpan dalam memori Pinia per sekolah, akun, dan kumpulan peran. State lama dihapus ketika identitas berubah atau pengguna keluar.
- `dashboard` memakai named route yang sama. `account` dipetakan ke `akun`. Rute yang belum tersedia tetap ditampilkan dengan statusnya. Keputusan izin tetap ada di Laravel.
- Proxy `localhost:3000` mengembalikan 401 untuk navigasi dan izin tanpa sesi. Akses dengan akun Laravel aktual belum diuji. Skrip lint belum tersedia.
- Lulus. Typecheck, build, tes standar (11/11), tes autentikasi sintetis, dan showcase. Tes sidebar memeriksa tujuh profil, urutan bertingkat, keyboard, menu aktif, refresh, perpindahan rute tanpa request ulang, 403, retry setelah putus jaringan, respons kosong, perubahan akun atau peran, dan logout.
- Berikutnya. Hubungkan menu yang belum tersedia ketika halaman fiturnya selesai, lalu verifikasi hak akses dengan akun uji Laravel.

## FE-NARA-005 · Shell dashboard sesuai referensi siswa

- Selesai. Header, sidebar desktop, tab bawah dan drawer mobile mengikuti referensi siswa dengan token NARA V2. Semua peran memakai pohon navigasi API yang sama. Tab hadir ketika API menyediakan itemnya, dan tab tanpa route tampil nonaktif.
- Lulus. Typecheck, build, tes standar 11/11 dan tes autentikasi sintetis. Browser menguji tujuh peran pada 360, 390, 768, dan 1440 px, termasuk keyboard, refresh deep link, 403, retry, perubahan akun, dan logout.
- Batas verifikasi. Kontrak menu saat ini belum menyertakan Belajar. Tab tersebut diuji melalui respons sintetis. Sesi Laravel terautentikasi belum diuji.
- Berikutnya. Konten dashboard siswa tetap dalam FE-NARA-015.

## FE-NARA-015 · Dashboard siswa · 14 Desember 2026

- Selesai di frontend. StudentDashboard.vue dan student.css, halaman dan layout dashboard, DashboardMenu, useApi, README, tests/auth.mjs dan tests/portal.test.mjs. Sapaan Naru dan tiga jumlah aktivitas menggunakan GET /api/v1/dashboards/student. Pilihan perasaan hanya di memori. Kartu tidak memuat riwayat anonim atau cuplikan cerita.
- Lulus. Typecheck, build, 12/12 tes, tes autentikasi, showcase enam viewport. Uji browser sintetis 360, 390, 768, 1440 px, keyboard, tujuh peran, ganti akun siswa, keluar lewat drawer, keadaan kosong, offline, respons tidak valid, 401/403/429/500 dan coba lagi. Tidak ada error aplikasi atau hidrasi yang terdeteksi. Bukti di screenshots/dashboard-siswa-390.png dan dashboard-siswa-1440.png.
- Batas verifikasi. Proxy lokal memberi 401 tanpa sesi. Sesi siswa Laravel aktual belum diuji. API hanya menyediakan jumlah aktivitas. Rute riwayat privat belum tersedia dan menu Belajar bergantung pada API.
- Berikutnya. Verifikasi dengan akun uji Laravel, sambungkan riwayat saat rute tersedia dan lanjutkan FE-NARA-016 sesuai backlog.
