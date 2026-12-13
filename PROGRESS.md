# Progres Frontend NARA

- Selesai dan diverifikasi sebelumnya: FE-NARA-001 sampai FE-NARA-003.
- Selesai: FE-NARA-004 UI login, sesi Sanctum/CSRF, refresh profil, arahkan berdasarkan role, keluar, ganti kata sandi, validasi dan pemetaan error.
- Verifikasi ulang pada FE-NARA-005. Tombol masuk dan ganti kata sandi kini mengirim formulir. `pnpm test:auth` lulus pada hasil build lokal dengan API sintetis, termasuk CSRF, refresh sesi, ganti kata sandi, logout, 403, 419, 422 dan 429.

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
