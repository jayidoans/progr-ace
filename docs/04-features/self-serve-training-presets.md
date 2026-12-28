# Preset Latihan Mandiri (5K, 10K, 21K)

Status: **sudah diimplementasikan** dan diuji di lingkungan lokal. Belum di-deploy.

Menggantikan [preset 21K lama](half-marathon-preset.md).

## Dua jalur

| Jalur | Penyusun program | Penilai |
|---|---|---|
| Coach | Coach | Otomatis, lalu Coach untuk hasil `NEEDS_REVIEW` |
| Mandiri (preset) | Sistem, dari pilihan Atlet | Otomatis saja (`evaluation_mode = 'AUTOMATIC'`) |

## Alur Atlet

Semuanya ada di halaman **Training**.

1. Jika belum punya Race Goal: pilih race dari daftar, atau isi jarak dan tanggal sendiri. Target waktu opsional.
2. Pilih panjang rencana yang masih muat sebelum race.
3. Centang minimal 3 hari lari.
4. Pilih long run Sabtu atau Minggu (harus termasuk hari yang dicentang).
5. Isi jarak mingguan dan lari terjauh sebulan terakhir.
6. Program langsung terbit.

Halaman ini hanya tampil pada mode Atlet. Akun Coach/Admin harus berganti ke mode Atlet.

## Preset

| Preset | Minggu | Min. jarak mingguan | Min. long run | 4 sesi jika | 5 sesi jika | Long run maks. |
|---|---|---|---|---|---|---|
| 5K | 8–12 | 10 km | 3 km | ≥ 14 km | ≥ 20 km | 10 km |
| 10K | 8–14 | 15 km | 5 km | ≥ 18 km | ≥ 24 km | 16 km |
| 21K | 12–16 | 20 km | 8 km | ≥ 20 km | ≥ 25 km | 20 km |

Jumlah minggu sudah termasuk minggu race.

## Cara jadwal disusun

Pola tiap minggu disimpan sebagai data di `training_presets` dan `training_preset_weeks`, dihitung mundur dari minggu race. Satu fungsi (`select_training_preset`) membangun semua jarak.

- Satu long run, satu sesi variasi (easy + strides, steady, tempo, atau interval), sisanya easy run.
- Long run mulai dari lari terjauh Atlet (dibatasi per preset) dan naik paling banyak 1 km per minggu rencana dari titik awal itu. Setelah minggu pemulihan, kenaikan dari minggu sebelumnya bisa lebih dari 1 km.
- Jarak sesi lain diskalakan 0,75–1,25 sesuai jarak mingguan Atlet.
- Sesi hanya di hari yang dicentang. Hari setelah long run dikosongkan bila masih ada pilihan lain.
- Ada minggu pemulihan dan taper. Minggu race berisi maksimal dua easy run dan sesi race.

Ini rencana pemula yang disusun dari prinsip umum latihan lari (kenaikan bertahap, mayoritas intensitas ringan, pemulihan, taper). Rencana ini **belum divalidasi oleh pelatih atau tenaga medis**. Sebaiknya seorang Coach meninjau angka di migrasi sebelum dipakai luas.

## Penilaian otomatis

Ditolak sebelum submit (claim tetap `DRAFT`):

- olahraga tidak sesuai;
- jarak atau durasi yang dibutuhkan target kosong;
- aktivitas lebih dari 1 hari dari jadwal (`Asia/Jakarta`).

| Pencapaian terhadap target | Hasil |
|---|---|
| ≥ 90% | `VERIFIED` |
| 50% sampai < 90% | `PARTIAL` |
| < 50% | `REJECTED` |

Jika ada lebih dari satu target, hasil terendah dipakai. Struktur interval/tempo hanya informasi.

Batasan: aktivitas manual diisi sendiri oleh Atlet.

## Menutup rencana

- Atlet membatalkan programnya sendiri dari halaman program.
- Pada atau setelah hari race, Atlet menyelesaikan Race Goal dari halaman **Race Goals**.

## Database dan hak akses

Migrasi:

1. `20261227100000_preset_automatic_evaluation.sql`
2. `20261227110000_personal_race_and_optional_target.sql`
3. `20261227120000_training_preset_templates.sql`

- `races.is_personal`: race pribadi hanya terbaca oleh pemilik, Coach yang dipilihnya, dan Admin ([akses Coach](coach-athlete-access.md)).
- Claim dan aktivitas preset tidak lagi terbaca Coach.
- `half_marathon_preset_requests` diganti nama menjadi `training_preset_selections`; hanya pemilik dan Admin yang membaca.
- `evaluation_mode`, `is_personal`, dan tabel template tidak bisa ditulis langsung oleh pengguna.

## Catatan deploy

Migrasi mengganti nama tabel dan menghapus `select_half_marathon_preset`. Terapkan migrasi dan deploy aplikasi dalam satu jendela rilis; di antara keduanya halaman Training versi lama akan error.

Program preset lama ditandai `AUTOMATIC`, dan claim preset yang masih `NEEDS_REVIEW` dinilai ulang dengan aturan baru.

## Pengujian

- `supabase/tests/database/training_presets.test.sql`
- `src/features/training-presets/preset.test.ts`
- `src/features/race-goals/schemas.test.ts`
