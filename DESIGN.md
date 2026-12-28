# Panduan Desain ProgrACE

Dibaca sebelum membuat atau mengubah UI. Berlaku di seluruh aplikasi. Contoh acuannya: tampilan Atlet di halaman **Training** (`app/dashboard/training/page.tsx`).

## Siapa yang memakai

Pelari yang membuka aplikasi sebentar, sering di ponsel dan di luar ruangan. Pertanyaan pertama mereka: **"Hari ini lari apa, dan sudah tercatat belum?"**

## Prinsip

1. **Satu fokus per layar.** Satu angka atau satu aksi paling menonjol. Yang lain jelas lebih kecil.
2. **Angka adalah isi.** Jarak, pace, dan persentase ditampilkan besar dengan `tabular-nums` dan satuan yang lebih kecil.
3. **Satu warna aksen.** Hijau. Warna lain hanya untuk status.
4. **Terbaca di luar ruangan.** Teks penting pakai `ink`, bukan abu-abu muda. Tanpa teks di atas gradien, blur, atau kaca.
5. **Satu ciri khas.** Deretan titik (dot matrix) untuk progres rencana. Jangan menambah hiasan lain.

## Token

Semua warna ditulis di `app/globals.css` (`:root` dan `html.dark`) dan dipetakan di `tailwind.config.ts`.

| Token Tailwind | Pemakaian |
|---|---|
| `bg-canvas` | Latar halaman |
| `bg-surface` | Kartu dan input |
| `bg-sunken` | Latar pilihan, status netral, hari istirahat |
| `text-ink` | Teks utama |
| `text-muted` | Teks pendukung (bukan untuk informasi penting) |
| `border-line`, `border-line-strong` | Garis pemisah; garis input dan tombol garis |
| `bg-accent`, `text-accent` | Aksi utama dan progres |
| `bg-accent-soft` | Sorotan |
| `warn`, `danger` (+ `-soft`, `-line`) | Status Partial/Draft dan Rejected/Missed |
| `text-on-accent`, `text-on-danger` | Teks di atas warna penuh |

**Jangan** memakai warna Tailwind mentah (`bg-gray-50`, `text-indigo-700`) atau override `html.dark`. Pengecualian: oranye Strava untuk tombol Strava dan penanda akun yang tersambung.

Peran Coach dan Atlet memakai warna yang sama; pembedanya teks.

## Tipografi

- Font: Geist.
- Judul halaman `text-2xl font-semibold tracking-tight`; judul bagian `text-base font-semibold`.
- Angka fokus `text-6xl font-semibold tracking-tight tabular-nums`.
- Label memakai huruf biasa. **Hindari** label kecil huruf kapital di atas setiap judul.

## Bentuk dan jarak

- Sudut: kartu `rounded-2xl`, kontrol `rounded-xl`.
- Pemisah cukup `border border-line`. Tanpa bayangan bertumpuk, tanpa kartu di dalam kartu.
- Tidak semua hal perlu kartu. Daftar sederhana cukup dengan garis pemisah.

## Status

Selalu pasangkan warna dengan teks atau bentuk, jangan warna saja.

| Status | Warna |
|---|---|
| Verified | aksen (hijau) |
| Partial, Draft | amber |
| Rejected, Missed | merah |
| Upcoming | netral |

## Gerak

Mengacu pada aturan [emilkowalski/skills](https://github.com/emilkowalski/skills).

- Tombol dan tautan berbentuk tombol: `active:scale-[0.97]`, 160 ms, ease-out. Pakai kelas `pa-press`.
- Animasi hanya `transform` dan `opacity`, umumnya di bawah 300 ms. Tidak memakai `transition: all`.
- Aksi yang dilakukan berulang kali tidak dianimasikan.
- Hormati `prefers-reduced-motion`.
- Tidak menambah library animasi tanpa alasan yang jelas.

## Teks

- Kalimat pendek dengan kata kerja: "Log this session", bukan "Submit".
- Istilah status sama di semua halaman.
- Bahasa antarmuka: Inggris.

## Komponen bersama

Pakai dari `src/features/ui/kit.tsx`: `PageHeader`, `InsightCard` (satu angka, satu visual kecil), `ProgressRing`, `DotLoader`, `primaryButton`, `outlineButton`. Untuk daftar orang dan status pakai `Avatar` dan `ComplianceBar` di `src/features/coaching/components/coach-ui.tsx`.

- Daftar memakai baris dengan garis pemisah, bukan kisi kartu.
- Teks panduan untuk onboarding, keadaan kosong, dan catatan manusia memakai `font-serif`. Bukan untuk label atau data.

## Warna latar

Latar terang memakai putih dan abu netral tanpa semburat hijau. Hijau hanya untuk aksi, status berhasil, dan progres.

## Gerak

Aturannya mengikuti panduan Emil Kowalski; semua ada di `app/globals.css`.

- Masuk dan buka memakai `--ease-out`, 150–250 ms; grafik dan cincin 500–700 ms sekali saat muncul.
- Halaman atau konten yang baru muncul memudar naik 6 px. Menu dan popup tumbuh dari tombol pembukanya.
- Kelas: `pa-pop`, `pa-grow-x`, `pa-grow-y`, `pa-ring`. Angka besar memakai `CountUp`.
- Entrance memakai fill `backwards` supaya tidak meninggalkan `transform` yang mengurung elemen `fixed`.
- Mati otomatis pada *reduce motion* dan saat mencetak.
- Teks fungsional minimal 11 px.

## Belum diterapkan

Halaman demo sengaja tidak diubah. Transisi modal dan toast belum ada; grafik minggu di halaman program Coach masih gaya batang lama.

Laporan cetak selalu memakai palet terang (seperti kertas), termasuk saat aplikasi dalam dark mode.
