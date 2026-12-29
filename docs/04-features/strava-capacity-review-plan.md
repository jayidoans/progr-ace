# Rencana: Kesiapan Review Strava (kapasitas 10 → 300 atlet)

Status: **diimplementasikan (29 Desember 2026), lihat [strava-compliance.md](strava-compliance.md)**. Dokumen ini catatan rencana awal. Disusun 29 Desember 2026 dari kode `HEAD` (7454bac).

Aturan Strava di bawah diringkas lewat agen pembantu dari [API Policy](https://www.strava.com/legal/api_policy), [API Agreement](https://www.strava.com/legal/api), [rate limits](https://developers.strava.com/docs/rate-limits/), dan [panduan branding](https://developers.strava.com/guidelines/). **Cocokkan dengan teks asli** sebelum memutuskan desain atau menyatakan patuh.

## Kondisi sekarang

| Area | Kondisi di kode |
|---|---|
| Disconnect | `delete_strava_connection` hanya menghapus `strava_connections`; aktivitas tetap ada (disengaja, lihat `admin-strava-access.md`) |
| Webhook | Tidak ada |
| Retensi | Aktivitas Strava dan `raw_data` disimpan tanpa batas |
| Akses coach | Kebijakan `activities_select_program_reviewer` membuka aktivitas yang diklaim kepada coach/reviewer; tidak ada persetujuan khusus untuk itu |
| Hasil turunan | `claim_validations` dan `validation_checks.actual_value` dihitung dari jarak/durasi Strava |
| Privasi | Tidak ditemukan halaman kebijakan privasi |
| Branding | Tombol connect buatan sendiri; tidak ada "Powered by Strava" / "View on Strava" |
| AI | Tidak ditemukan dependensi AI (baik, AI atas data Strava dilarang) |

## Tahap 0 — Keputusan dan konfirmasi (sebelum desain tahap 3)

Tanyakan ke developers@strava.com:

1. Bolehkah coach yang ditugaskan melihat aktivitas yang **diajukan atlet sendiri**, dengan persetujuan eksplisit? (Policy 2.3, 5.13, 6.1)
2. Apakah batas cache 7 hari berlaku untuk bukti latihan yang diajukan atlet? (6.2)
3. Apakah hasil evaluasi (mis. PASS/PARTIAL, total jarak) termasuk data turunan yang wajib dihapus? (7.4)

Jika jawaban 1 atau 2 "tidak", pilihan desainnya:

- **A. Sementara:** data Strava dihapus setelah 7 hari; yang disimpan hanya status hasil (tergantung jawaban 3). Riwayat dan progres menjadi lebih miskin.
- **B. Strava tidak jadi bukti untuk coach:** data Strava hanya dilihat atlet; bukti untuk coach berasal dari input manual atau file yang diunggah atlet.

Menyalin data Strava otomatis ke field "manual" bukan jalan keluar.

## Tahap 1 — Tidak bergantung pada jawaban Strava

- Halaman publik kebijakan privasi (data yang diambil, siapa yang melihat, cara mencabut izin, cara minta hapus) dan kontak dukungan.
- Layar persetujuan sebelum connect, termasuk persetujuan berbagi ke coach.
- Tombol "Connect with Strava" resmi, "Powered by Strava", dan tautan "View on Strava" pada setiap aktivitas Strava (dari `external_activity_id`).
- Tinjau scope `activity:read_all`: jelaskan alasannya atau turunkan ke `activity:read`.

Database: `strava_connections` + `coach_sharing_consented_at`, `consent_version`. Aktifkan syarat persetujuan di `can_review_activity_evidence`. Koneksi lama harus menyetujui ulang.

## Tahap 2 — Penghapusan dan webhook

- Endpoint `app/api/strava/webhook`: verifikasi `hub.challenge` (GET) dan terima event (POST), balas cepat, proses lewat cron yang sudah ada.
- Tangani: izin dicabut → hapus semua data Strava atlet; aktivitas dihapus/diubah → ikuti dalam 48 jam.
- Disconnect dari aplikasi juga menghapus data, dengan konfirmasi ke atlet.
- Event tidak boleh langsung dipercaya: cocokkan `subscription_id`, dan pastikan ke API sebelum menghapus jika memungkinkan.

Database:

- `strava_webhook_events` baru: RLS aktif tanpa policy untuk browser; hanya service role.
- Penghapusan lewat RPC `security definer`. `claim_activities` memakai `on delete restrict` dan bukti terkunci oleh trigger, jadi usulannya **mengosongkan** field Strava (bukan menghapus baris) dan menandai `strava_redacted_at`. Constraint dan trigger perlu disesuaikan.
- Field turunan (`validation_checks.actual_value`) dikosongkan sesuai jawaban pertanyaan 3.
- `notes` dan `rpe` tulisan atlet dapat dipertahankan.

## Tahap 3 — Retensi dan akses coach

Ikuti hasil tahap 0 (tetap seperti sekarang, A, atau B). Jika A: job harian mengosongkan data Strava berumur > 7 hari; analitik dan evaluasi diubah agar tidak membaca ulang data yang sudah kosong.

## Tahap 4 — Pengajuan

- Screenshot semua tempat data Strava tampil (dashboard, aktivitas, detail, evaluasi, validasi coach, admin) dan tombol connect. Pakai data contoh.
- Isi [formulir Developer Program](https://share.hsforms.com/1VXSwPUYqSH6IxK0y51FjHwcnkd8) (isinya belum bisa dibaca).
- Pastikan akun developer berlangganan Strava aktif.

Persetujuan tidak dijamin dan tidak ada tenggat review. Sebelum disetujui, atlet tambahan tidak bisa dihubungkan.

## Verifikasi tiap tahap

Lint, type check, tes, tes RLS di `supabase/tests` (coach tanpa persetujuan ditolak; event webhook tidak terbaca browser; penghapusan tidak menyentuh atlet lain), lalu uji dengan akun Strava sendiri.
