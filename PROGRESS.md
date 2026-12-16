# Progres Frontend NARA

## Integrasi routing development · 16 Desember 2026

- Backend sekarang memiliki router berbasis database yang diuji memakai fixture sintetis rollback. Flag frontend `NUXT_PUBLIC_REPORTING_ACTIVE` tetap false untuk sekolah pilot. UAT manual halaman `/lapor/tanpa-nama` menunggu tenant terisolasi dan konfigurasi routing yang disahkan.
- Tanda terima dari respons 201 telah diuji di browser dengan data sintetis pada tes sebelumnya. Pengiriman ke database sekolah pilot tetap tertutup.
- Typecheck dan build frontend lulus ulang setelah implementasi router backend. Pengujian tombol terhadap endpoint dengan fixture rollback sudah tercakup pada tes backend; UAT browser pada tenant khusus belum dijalankan.

## Pemeriksaan kesiapan pengiriman anonim · 16 Desember 2026

- `NUXT_PUBLIC_REPORTING_ACTIVE` pada development dan `.env.example` bernilai false. Tombol Kirim cerita mengikuti flag ini dan guard submit tetap ada. Respons 503 tampil sebagai penolakan yang jelas, sedangkan tanda terima hanya berasal dari respons 201.
- Backend memiliki 0 aturan routing aktif dan 0 tim independen aktif. Status integrasi pengiriman nyata **BLOCKED**. `pnpm exec nuxt typecheck` dan `pnpm build` lulus. Jalur receipt sukses hanya diuji dengan respons sintetis, belum dengan routing sekolah yang disahkan.
- Berikutnya backend menyelesaikan routing dan konfigurasi sekolah, lalu uji pengiriman anonim end-to-end sebelum mengaktifkan flag.

## Umpan balik pengiriman anonim · 16 Desember 2026

- Pada langkah tinjau, HTTP 503 sekarang menampilkan pesan bahwa pengiriman belum tersedia dan cerita belum tersimpan. Fokus berpindah ke pesan agar hasil klik terlihat. Navigasi kembali tetap tersedia setelah penolakan yang pasti.
- Saat pelaporan nonaktif, pesan yang sama muncul dekat tombol kirim. Tes browser pelaporan diperbarui untuk wizard aktual, meliputi keadaan nonaktif, 503, dan tanda terima sukses sintetis.
- Backend masih memakai routing pelaporan tertutup. Pengiriman nyata menunggu kesiapan routing dan SOP sekolah.
- Verifikasi lulus: `pnpm typecheck`, `pnpm build`, `pnpm test:showcase` pada enam viewport, dan `pnpm test` dengan 17 tes. Skenario HTTP 503 memakai respons sintetis. Klik pada server development pengguna belum diamati langsung.

- Selesai dan diverifikasi sebelumnya: FE-NARA-001 sampai FE-NARA-003.
- Selesai: FE-NARA-004 UI login, sesi Sanctum/CSRF, refresh profil, arahkan berdasarkan role, keluar, ganti kata sandi, validasi dan pemetaan error.
- Verifikasi ulang pada FE-NARA-005. Tombol masuk dan ganti kata sandi kini mengirim formulir. `pnpm test:auth` lulus pada hasil build lokal dengan API sintetis, termasuk CSRF, refresh sesi, ganti kata sandi, logout, 403, 419, 422 dan 429.

## FE-NARA-025 — Student Story

Selesai dikerjakan UI-nya pada sesi ini. Halaman `/cerita` dibuat untuk siswa dengan form topik dan isi cerita, riwayat pribadi, dan pesan bahwa cerita terpisah dari laporan resmi. API client `useApi` diperluas dengan `topics()`, `stories()`, dan `createStory()`. Halaman lama `/bercerita` diarahkan ke `/cerita`.

- `app/pages/cerita.vue` — halaman baru, layout dashboard, validasi Zod, loading/error/empty state, riwayat cerita.
- `app/composables/useApi.ts` — ditambahi metode story sesuai kontrak BE-NARA-028 (`/counseling/topics`, `/me/stories`, `POST /stories`).
- `app/pages/bercerita.vue` — redirect ke `/cerita`.
- Typecheck, build, dan `pnpm test` (12/12) lulus.

Pembaruan 15 Desember 2026. Halaman kini menghapus riwayat saat berganti sesi, tidak menampilkan isi cerita dalam daftar, menangani loading, kegagalan dan retry secara terpisah, serta memeriksa respons sebelum menampilkan sukses. Sidebar dan tab bawah memetakan `my-stories` ke `/cerita`. Pengiriman membutuhkan penerima yang dikonfirmasi API. Endpoint yang tercantum belum menyediakan penerima dan route BE-NARA-028 belum terdaftar di Laravel, sehingga pengiriman belum dapat diverifikasi dan tombol ditahan saat penerima tidak tersedia. Berikutnya backend menyediakan endpoint serta informasi penerima aman, kemudian uji dengan sesi siswa sintetis.

Verifikasi frontend. `pnpm typecheck`, `pnpm build`, `pnpm test` (12/12), dan `pnpm test:showcase` (enam viewport) lulus. Pengiriman cerita aktual, respons penerima, dan browser khusus halaman cerita pada 360, 390, 768, dan 1440 px belum diverifikasi. Build menghasilkan peringatan performa plugin dari bundler, tanpa kegagalan.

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

## FE-NARA-016 · Pemilihan metode dan langkah pelaporan · 15 Desember 2026

- Selesai. Halaman /lapor membandingkan Tanpa Nama dan Identitas Rahasia, menampilkan batas privasi, bantuan langsung, keluar cepat, serta langkah kategori, kejadian, dan tinjau. Pilihan kategori, posisi pelapor, dan lokasi berasal dari GET /api/v1/reports/references tanpa cookie. Isian hanya berada di memori komponen dan dibersihkan ketika keluar.
- Pengiriman laporan belum diaktifkan. Tidak ada tombol kirim atau simulasi keberhasilan. Ketika referensi kosong atau gagal dimuat, halaman menampilkan keadaan aman dan retry.
- Verifikasi. Typecheck, build, tes 13/13, dan showcase enam viewport lulus. Tes browser FE-016 lulus pada 360, 390, 768, dan 1440 px dengan data sintetis. Console dan overflow diperiksa. Screenshot di screenshots/reporting-390.png dan reporting-1440.png. Pengiriman aktual belum diuji karena belum termasuk FE-016. Berikutnya FE-NARA-017.

## FE-NARA-017 · Laporan Tanpa Nama · 15 Desember 2026

- Selesai di frontend. Rute /lapor/tanpa-nama memakai klien POST anonim tanpa cookie. Pilihan referensi diambil tanpa cookie. Pengiriman tetap nonaktif secara bawaan. Nomor dan kunci hanya ditampilkan setelah respons 201 valid, hanya di memori, dan hilang saat reload atau keluar cepat. Kesalahan validasi, jaringan, serta respons tanpa konfirmasi ditangani tanpa sukses semu. Ketika hasil jaringan tidak pasti, pengiriman ulang ditahan.
- Bukti opsional hanya dipilih di perangkat. Endpoint unggah anonim BE-NARA-019 belum terdaftar di routes/api.php, sehingga tidak ada unggahan atau klaim unggah berhasil. Uji unggah gagal sesudah laporan sukses belum dapat dilakukan terhadap backend aktual.
- Verifikasi. Typecheck, build, tes 14/14 dan showcase enam viewport lulus. Tes browser sintetis mencakup empat lebar layar, tanpa cookie, kunci tidak masuk URL atau storage, reload, dan pelaporan nonaktif. Berikutnya hubungkan unggah bukti setelah BE-NARA-019 tersedia dan verifikasi sesi sekolah dengan backend aktual.

## Laporan saya · 15 Desember 2026

- Selesai di frontend. Menu `my-reports` menuju `/laporan-saya`. Daftar memakai GET `/me/reports?page=N` dan detail memakai GET `/me/reports/{id}` dengan sesi. Daftar hanya menampilkan nomor, status, waktu lokal, dan tautan detail. Detail hanya menampilkan status serta timeline publik dari kontrak. Respons dibersihkan saat akun berubah atau halaman ditutup. Laporan anonim tetap di jalur nomor dan kunci.
- Verifikasi. Typecheck, build, tes 15/15, dan showcase enam viewport lulus. Tes browser sintetis mencakup empat lebar layar, keadaan kosong, 403, detail, dan pergantian akun. Sesi Laravel aktual belum diuji.
- Berikutnya. Periksa dengan akun siswa uji di Laravel dan lanjutkan integrasi pelaporan rahasia FE-NARA-018 sesuai prioritas proyek.

## Konsultasi saya · 15 Desember 2026

- Selesai di frontend. Menu API `my-consultations`, tab bawah, dan pintasan dashboard siswa menuju `/konsultasi-saya`. Halaman menyiapkan daftar permintaan, pilihan topik, input waktu WIB, pengiriman dengan CSRF, dan pembatalan. Waktu REQUESTED diberi label menunggu konfirmasi. State dibersihkan saat akun berganti atau halaman ditutup.
- Kendala integrasi. Route GET `/me/consultations`, POST `/consultations`, dan POST `/consultations/{id}/cancel` BE-NARA-030 belum terdaftar di Laravel. Saat 404, halaman menampilkan layanan belum tersedia dan tidak membuka formulir. Pengiriman serta pembatalan aktual belum diverifikasi.
- Lulus. Typecheck, build, tes 16/16, showcase enam viewport. Tes browser sintetis memeriksa 360, 390, 768, 1440 px, 404, retry, status REQUESTED, penolakan waktu lampau, pengiriman sintetis, console, dan overflow. Berikutnya selesaikan BE-NARA-030 lalu uji dengan akun siswa sintetis.

## Modal Bercerita di Landing Services · 15 Desember 2026

- Tampilan modal Bercerita diperbarui dengan lebar adaptif, hierarki judul yang jelas, kartu informasi yang tidak menyerupai tombol aktif, pesan status layanan, dan tombol tutup lebar. Komponen modal lain tetap memakai gaya existing.
- Bukti visual sintetis tersedia di screenshots/landing-bercerita-modal-390.png dan landing-bercerita-modal-1440.png. Pemeriksaan browser memastikan modal masuk viewport dan menampilkan tiga opsi. Typecheck, build, tes 16/16, dan showcase enam viewport lulus.

## Scrollbar modal Bercerita · 15 Desember 2026

- Area scroll dipindahkan ke kontainer di dalam dialog agar rounded corner modal utuh. Scrollbar memakai thumb pastel teal, track transparan, lebar 6 px, dan tanpa tombol panah. Modal lain mempertahankan gaya existing.
- Lulus. Typecheck, build, tes 16/16 dan showcase enam viewport. Tes browser pada tinggi 560 px membuktikan kontainer dalam dapat digulir, dialog luar tetap clipped, dan modal tidak keluar dari viewport. Bukti sintetis di screenshots/landing-bercerita-modal-scroll-390.png.
