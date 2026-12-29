# Akses Coach ke data Atlet

Coach hanya melihat Atlet yang **memilihnya**. Admin tetap melihat semua.

## Alur

1. Atlet membuka **Profile → Your coach**, lalu memilih Coach.
2. Coach langsung bisa melihat nama, email, Race Goal, dan race pribadi Atlet itu, serta membuat program untuknya.
3. Atlet bisa melepas Coach kapan saja. Akses dicabut seketika; tidak ada data yang dihapus, dan memilih Coach yang sama lagi mengembalikannya.

Coach tidak bisa menambahkan Atlet sendiri. Atlet tanpa Coach, termasuk semua pengguna preset mandiri, tidak terlihat oleh Coach mana pun.

Program preset (`evaluation_mode = AUTOMATIC`) beserta claim dan aktivitasnya tidak terlihat oleh Coach, walaupun Atletnya punya Coach. Race Goal-nya terlihat.

## Setelah Coach dilepas

- Atlet tetap melihat program yang dibuat Coach itu, dan bisa membatalkannya sendiri tanpa persetujuan.
- Draft yang belum terbit tidak menghalangi Atlet memilih preset.
- Claim yang menunggu review tetap menunggu (hanya Admin yang bisa menilainya).
- Coach tidak lagi menerima notifikasi yang memuat nama Atlet. Notifikasi lama di kotak masuknya tidak dihapus.

## Database

Migrasi `20261228100000_coach_athlete_access.sql`:

- Tabel `coach_athletes`, hanya bisa dibaca peserta relasinya dan Admin, dan hanya berubah lewat `add_my_coach` / `remove_my_coach`.
- `coaches_athlete()` dan `coaches_race_goal()` dipakai oleh policy RLS dan setiap fungsi `security definer` yang memberi akses Coach.
- Relasi lama diisi otomatis dari program Coach yang berstatus `DRAFT` atau `PUBLISHED`.

**Kalau menambah fungsi atau policy baru untuk Coach, pakai kedua fungsi itu.** `created_by` saja tidak cukup. Test: `supabase/tests/database/coach_athlete_access.test.sql`.

## Saat rilis

Atlet yang punya Race Goal tetapi belum punya program dari Coach tidak akan muncul di daftar Coach sampai mereka memilih Coach. Beri tahu mereka.

Belum ada: persetujuan dari sisi Coach, tombol Coach untuk melepas Atlet, dan notifikasi saat Coach dipilih.

Synced Strava Data is never visible to a Coach or Administrator. A Coach sees only the record an athlete confirmed from it (distance, duration, date and a Strava link). See [strava-compliance.md](strava-compliance.md).
