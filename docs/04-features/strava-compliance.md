# Kepatuhan Strava dan pengajuan kenaikan limit

Disusun 29 Desember 2026 dari teks [API Agreement](https://www.strava.com/legal/api) dan [API Policy](https://www.strava.com/legal/api_policy) (berlaku 1 Juni 2026), [rate limits](https://developers.strava.com/docs/rate-limits/), [brand guidelines](https://developers.strava.com/guidelines/), dan [FAQ](https://communityhub.strava.com/developers-knowledge-base-14/strava-api-faq-12906). Ini pembacaan teknis, bukan nasihat hukum. **Persetujuan sepenuhnya keputusan Strava.**

## Keputusan produk: prefill yang dikonfirmasi atlet (29 Desember 2026)

Pemilik produk memutuskan jarak, durasi, dan waktu lari dari Strava boleh diisikan ke formulir, dikonfirmasi atlet (dengan RPE wajib), lalu **disimpan permanen** sebagai catatan latihan yang bisa dilihat Coach, disertai tautan ke Strava. Heart rate diambil hanya sebagai panduan RPE, terlihat atlet saja, tidak ikut disimpan di catatan, dan terhapus dalam 7 hari.

**Risiko yang diterima:** Strava dapat menilai ini sebagai penyimpanan data Strava melewati 7 hari (6.2) dan penampilan ke orang lain (2.3). Pengajuan limit bisa ditolak atau akses API dicabut. Tanyakan ke developers@strava.com; jika tidak boleh, hilangkan prefill (atlet mengetik sendiri). Jangan menyatakan kepada Strava bahwa data mereka tidak pernah dilihat coach.

Batasannya: catatan hasil konfirmasi dikosongkan saat disconnect, pencabutan izin, atau aktivitasnya dihapus di Strava. Elevasi tidak diambil. Sesi lama yang angkanya terhapus bisa diisi ulang atlet.

## Tafsiran untuk data yang diambil

Policy 2.3 dan 6.2 melarang data Strava ditampilkan ke orang lain. Policy 6.1 ("Unless ... 9,999 or less") dan 5.13 ("prior express consent") bisa dibaca lebih longgar, dan Strava belum menjawab pertanyaan developer soal akses coach. ProgrACE memakai tafsiran paling ketat: **data Strava hanya untuk atlet pemiliknya.**

## Yang sudah diterapkan

| Aturan | Penerapan |
|---|---|
| 2.3, 6.1, 6.2 tampil hanya ke pemilik | RLS menutup aktivitas hasil sync untuk Coach dan Admin, dan baris itu tidak bisa menjadi bukti. Hanya catatan yang dikonfirmasi atlet yang menjadi bukti (lihat keputusan di atas). Angka turunan lama di program Coach dihapus. |
| 6.2 cache maksimal 7 hari | Cron Worker menjalankan `purge_expired_strava_data`; sync tidak menjangkau lebih dari 7 hari. |
| 6.3 penghapusan di Strava | Webhook `/api/strava/webhook`, diproses cron setelah dikonfirmasi ke Strava. |
| 7.4, 2.5 cabut izin dan hapus | Disconnect atau pencabutan menghapus data dan mencatat konfirmasi yang tampil di halaman Strava. |
| 2.1, 7.2 persetujuan | Layar persetujuan sebelum connect dan sync, versi tercatat di `strava_consents`. |
| 2.2 akses data sendiri | `/api/account/export`. |
| 2.4, 7.3, 9.2 | `/privacy`, `/terms`, kontak dukungan, tautan ke pengaturan Strava. |
| 4.4 Garmin | Nama perangkat Garmin ditampilkan bersama datanya, jika Strava mengirimnya. |
| Brand | "Powered by Strava", tautan "View on Strava". |
| 7.1 privasi Strava | Scope diturunkan ke `activity:read`, sehingga aktivitas "Only You" tidak diambil. |
| 5.3 larangan AI | Aplikasi tidak memakai AI. |

Sesi yang sudah disubmit tidak dihapus: hasilnya dan catatan atlet tetap, data Strava dikosongkan (`strava_redacted_at`).

## Langkah operator (belum dilakukan)

Urutan penting. **Migrasi `20261229100000` (bersama `20261229110000`) menghapus permanen data Strava berumur lebih dari 7 hari** begitu cron berjalan. Backup database dulu jika perlu, dan pertimbangkan bahwa salinan backup berisi data Strava juga wajib dibuang.

1. Di Cloudflare (Worker `progr-ace`), tambahkan secret `STRAVA_WEBHOOK_VERIFY_TOKEN` dan variabel `SUPPORT_CONTACT_EMAIL`. Pastikan `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `STRAVA_TOKEN_ENCRYPTION_KEY`, `SUPABASE_SECRET_KEY` tersedia untuk Worker.
2. Terapkan migrasi ke database hosted, lalu deploy (push ke `main`) pada jendela yang sama.
3. Buat subscription webhook sekali saja:

   ```bash
   curl -X POST https://www.strava.com/api/v3/push_subscriptions -F client_id=$STRAVA_CLIENT_ID -F client_secret=$STRAVA_CLIENT_SECRET -F callback_url=https://progr-ace.idoans.app/api/strava/webhook -F verify_token=$STRAVA_WEBHOOK_VERIFY_TOKEN
   ```

4. Simpan `id` dari jawabannya sebagai `STRAVA_WEBHOOK_SUBSCRIPTION_ID`. Tanpa ini semua event diabaikan.
5. Tombol resmi "Connect with Strava" sudah dipasang (`public/strava/connect-with-strava-orange.svg`, dari paket 1.1 di developers.strava.com).
6. Pastikan akun developer punya langganan Strava aktif (syarat Standard Tier), dan ikon serta nama aplikasi di pengaturan API tidak memakai merek Strava.
7. Minta atlet yang sudah terhubung membuka halaman Strava dan menyetujui ulang. Untuk scope baru, mereka perlu Disconnect lalu Connect lagi.
8. Siapkan proses manual: permintaan hapus akun (maks. 30 hari, balas tertulis), laporan insiden ke legal@strava.com dalam 24 jam.

## Risiko dan pertanyaan terbuka untuk developers@strava.com

- **Policy 5.2 (bersaing dengan Strava).** Strava memiliki produk rencana latihan lari (Runna). Aplikasi rencana latihan bisa dinilai bersaing.
- **Policy 5.4 (analitik).** ProgrACE menjumlahkan jarak minggu berjalan dan menilai sesi preset, hanya untuk atlet itu sendiri. Teksnya luas; tanyakan apakah ini diperbolehkan.
- **Data turunan.** Status sesi (VERIFIED/PARTIAL/REJECTED) disimpan setelah angkanya dihapus. Tanyakan apakah ini termasuk data turunan yang wajib dihapus.
- **Akses coach dengan persetujuan.** Jika Strava mengizinkan, pembatasan bisa dilonggarkan.
- **Backup database.** Data yang sudah dihapus masih ada di backup Supabase sampai masa simpan backup habis.

## Pengajuan

Kapasitas sampai 10 atlet tidak perlu review. Di atasnya (misalnya 200) masuk Standard Tier dengan review, lewat [formulir Developer Program](https://share.hsforms.com/1VXSwPUYqSH6IxK0y51FjHwcnkd8). Halaman rate limits menyebut Strava menaikkan rate limit hanya untuk aplikasi yang mendekati kapasitas.

Lampirkan screenshot (data contoh, bukan data asli): layar persetujuan, tombol Connect with Strava, daftar dan detail aktivitas, "Running this week" di dashboard, formulir konfirmasi, tampilan Coach atas catatan yang dikonfirmasi, halaman privasi.

Draf penjelasan aplikasi:

> ProgrACE helps running athletes follow a training plan. An athlete can connect their own Strava account to see their runs from the last seven days. Fetched Strava Data is shown only to that athlete and deleted within seven days. Heart rate is shown only to the athlete as a guide for their own effort rating. When the athlete chooses a run for a training session, its distance, duration and start time are prefilled into a form; after the athlete confirms them and rates their effort, ProgrACE keeps them with a link to the Strava activity, and the athlete's own coach can see them. They are removed on disconnect, revocation or deletion at Strava. ProgrACE does not collect location, and does not use AI, advertising, or cross-athlete analytics on Strava Data.

## Paket pengajuan (folder Downloads) perlu disesuaikan

Draf di `Strava-Submission/1-application.md` dibuat sebelum keputusan prefill. Sebelum dikirim, perbarui:

- Pakai "Application Description" dari dokumen ini: catatan yang dikonfirmasi atlet disimpan dan terlihat coach. Kalimat "Coaches cannot see it" dan "only in self-scored programs" tidak lagi benar.
- Elevasi tidak lagi diambil.
- Ambil ulang screenshot (tombol resmi, formulir konfirmasi, slider RPE).
- `/privacy` di aplikasi adalah versi resmi; `3-privacy-policy.md` masih draf lama.

## Rilis dari rumah (urutan wajib)

Push ke `main` langsung men-deploy production, jadi **database harus naik lebih dulu**. Semua perintah dijalankan di folder project, di jaringan yang bisa mengakses Supabase (project `oimllvifalokdmywczcb`).

1. Backup database (berisi data pribadi: simpan di luar repo, hapus setelah rilis terbukti aman karena juga memuat data Strava lama):
   ```bash
   npx supabase db dump --linked --data-only --use-copy -f ../progr-ace-db-backup.sql
   ```
2. Lihat migrasi yang akan diterapkan. Harus ada `20261229100000` dan `20261229110000`:
   ```bash
   npx supabase db push --dry-run
   ```
3. Siapkan variabel Cloudflare (tiap perintah menanyakan nilainya):
   ```bash
   npx wrangler secret put SUPPORT_CONTACT_EMAIL
   ```
   ```bash
   npx wrangler secret put STRAVA_WEBHOOK_VERIFY_TOKEN
   ```
4. Terapkan migrasi. **Sejak ini data Strava lama mulai dihapus permanen**, dan aplikasi lama bisa error sampai langkah 5 selesai:
   ```bash
   npx supabase db push
   ```
5. Gabung dan push:
   ```bash
   git switch main && git merge --ff-only feat/strava-compliance && git push origin main
   ```
6. Setelah build Cloudflare sukses, buka `/privacy` (harus 200) lalu buat subscription webhook (curl di atas), dan simpan id-nya:
   ```bash
   npx wrangler secret put STRAVA_WEBHOOK_SUBSCRIPTION_ID
   ```
7. Cek dengan akun sendiri: setujui, connect, sync, "Use for training", disconnect.

Kalau aplikasi error setelah deploy: `npx wrangler rollback` mengembalikan kode, tetapi **tidak** mengembalikan database. Data yang terhapus hanya bisa dipulihkan dari backup langkah 1.

## Pemeriksaan per permintaan (29 Desember 2026)

| Permintaan | Keadaan |
|---|---|
| Prefill dari Strava, atlet tinggal konfirmasi | Ada, dengan tautan "View on Strava" |
| Heart rate sebagai panduan RPE, lalu terhapus | Ada; hanya atlet yang melihat |
| RPE berupa slider dan wajib | Ada |
| Jam, menit, detik terpisah | Aktivitas, hasil race, target finish, form rencana |
| Sesi lama bisa diisi ulang | Ada |
| Tombol resmi "Connect with Strava" | Terpasang |
| Privasi dan ketentuan lengkap | Diperbarui; belum ditinjau ahli hukum |
| Backup kode | Tag `backup/pre-strava-compliance-2026-12-29` dan bundle di folder induk |
| `/privacy` bisa dibuka di situs live | Baru setelah rilis |
| Sync ke Strava asli dan subscription webhook | Belum diuji; langkah 6 dan 7 |
